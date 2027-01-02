import type { Handler } from "@netlify/functions";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isAuthenticated } from "./_lib/auth";
import { getSupabaseAdmin } from "./_lib/supabase";

/**
 * Moderálás: a bejelentések listája és a rájuk hozott döntések.
 *
 * GET  /api/moderation?status=open|resolved|dismissed  → bejelentések, a
 *      bejelentett tartalom mostani állapotával és a felhasználó adataival
 * POST /api/moderation  { reportId, action, note? }     → egy döntés
 *
 * Minden döntés bekerül a moderation_actions naplóba, így később is látszik,
 * mi történt és miért — és a felhasználót érintők (ghost, tiltás) visszavonhatók.
 */

type ReportStatus = "open" | "resolved" | "dismissed";
const STATUSES: ReportStatus[] = ["open", "resolved", "dismissed"];

export type ModerationAction =
  | "dismiss"
  | "resolve"
  | "reopen"
  | "delete_content"
  | "remove_avatar"
  | "ghost_user"
  | "unghost_user"
  | "ban_user"
  | "unban_user";

const ACTIONS: ModerationAction[] = [
  "dismiss",
  "resolve",
  "reopen",
  "delete_content",
  "remove_avatar",
  "ghost_user",
  "unghost_user",
  "ban_user",
  "unban_user",
];

/** Milyen állapotba kerül tőle a bejelentés; null: marad, ahogy volt. */
const STATUS_AFTER: Record<ModerationAction, ReportStatus | null> = {
  dismiss: "dismissed",
  resolve: "resolved",
  reopen: "open",
  delete_content: "resolved",
  remove_avatar: "resolved",
  ghost_user: "resolved",
  ban_user: "resolved",
  // A visszavonás a felhasználóra vonatkozik, nem a bejelentésre.
  unghost_user: null,
  unban_user: null,
};

const PAGE_SIZE = 100;
// Supabase auth "tiltás": nincs "örökre", ez ~100 év.
const BAN_FOREVER = "876000h";
const SIGNED_URL_SECONDS = 60 * 30;

type TargetType = "profile" | "message" | "group_message" | "biznisz" | "comment" | "request";

/** Melyik tábla és melyik bucket tartozik egy bejelentett tartalomtípushoz. */
const TARGETS: Record<Exclude<TargetType, "profile">, { table: string; textColumn: string; bucket: string | null }> = {
  message: { table: "messages", textColumn: "text", bucket: "messageImages" },
  group_message: { table: "group_chat_messages", textColumn: "text", bucket: null },
  biznisz: { table: "buziness", textColumn: "description", bucket: "buzinessImages" },
  comment: { table: "comments", textColumn: "text", bucket: "comments" },
  request: { table: "requests", textColumn: "description", bucket: "requests" },
};

interface ReportRow {
  id: number;
  created_at: string;
  author: string;
  reported_profile_id: string | null;
  reason: string;
  description: string;
  target_type: TargetType;
  target_id: string | null;
  target_excerpt: string | null;
  status: ReportStatus;
  resolved_at: string | null;
  resolution: string | null;
  moderator_note: string | null;
}

function json(statusCode: number, body: unknown) {
  return { statusCode, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

function str(value: unknown, max = 2000): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim().slice(0, max) : null;
}

/** A tárolt képútvonalak egy tartalomsorból, típusonként más oszlopban. */
function imagePaths(type: TargetType, row: Record<string, unknown>): string[] {
  if (type === "message") {
    const images = row.images as string[] | null;
    if (images && images.length) return images;
    return row.image ? [row.image as string] : [];
  }
  if (type === "comment") return row.image ? [row.image as string] : [];
  if (type === "request") return (row.images as string[] | null) ?? [];
  if (type === "biznisz") {
    return ((row.images as string[] | null) ?? []).flatMap((raw) => {
      try {
        const parsed = JSON.parse(raw);
        return typeof parsed?.path === "string" ? [parsed.path] : [];
      } catch {
        return [];
      }
    });
  }
  return [];
}

async function loadTarget(supabase: SupabaseClient, report: ReportRow) {
  if (report.target_type === "profile" || !report.target_id) return null;
  const target = TARGETS[report.target_type];
  if (!target) return null;
  const { data } = await supabase.from(target.table).select("*").eq("id", report.target_id).maybeSingle();
  return data as Record<string, unknown> | null;
}

async function signedUrls(supabase: SupabaseClient, bucket: string | null, paths: string[]) {
  if (!bucket || !paths.length) return [];
  const { data } = await supabase.storage.from(bucket).createSignedUrls(paths, SIGNED_URL_SECONDS);
  return (data ?? []).flatMap((d) => (d.signedUrl ? [d.signedUrl] : []));
}

function avatarUrl(supabase: SupabaseClient, uid: string, avatar: string | null): string | null {
  if (!avatar) return null;
  if (avatar.startsWith("http")) return avatar;
  // Same layout as the app (lib/functions/avatarPaths.ts): `<uid>/<file>`.
  return supabase.storage.from("avatars").getPublicUrl(`${uid}/${avatar}`).data.publicUrl;
}

async function list(status: ReportStatus) {
  const supabase = getSupabaseAdmin();
  const { data: reports, error } = await supabase
    .from("reports")
    .select("*")
    .eq("status", status)
    .order("created_at", { ascending: status === "open" })
    .limit(PAGE_SIZE);
  if (error) return json(500, { error: error.message });
  const rows = (reports ?? []) as ReportRow[];

  const userIds = [...new Set(rows.flatMap((r) => [r.author, r.reported_profile_id]).filter(Boolean))] as string[];
  const [{ data: profiles }, { data: allReports }, { count: openTotal }] = await Promise.all([
    userIds.length
      ? supabase.from("profiles").select("id, full_name, username, avatar_url, bad_boy").in("id", userIds)
      : Promise.resolve({ data: [] }),
    userIds.length
      ? supabase.from("reports").select("reported_profile_id").in("reported_profile_id", userIds)
      : Promise.resolve({ data: [] }),
    supabase.from("reports").select("id", { count: "exact", head: true }).eq("status", "open"),
  ]);

  const reportsAgainst = new Map<string, number>();
  for (const r of (allReports ?? []) as { reported_profile_id: string }[]) {
    reportsAgainst.set(r.reported_profile_id, (reportsAgainst.get(r.reported_profile_id) ?? 0) + 1);
  }

  // Tiltás csak az auth sémában látszik; felhasználónként egy hívás, de egy
  // oldalon legfeljebb pár tucat különböző bejelentett van.
  const reportedIds = [...new Set(rows.map((r) => r.reported_profile_id).filter(Boolean))] as string[];
  const bannedUntil = new Map<string, string | null>();
  await Promise.all(
    reportedIds.map(async (id) => {
      const { data } = await supabase.auth.admin.getUserById(id);
      const until = (data?.user as { banned_until?: string | null } | undefined)?.banned_until ?? null;
      bannedUntil.set(id, until && new Date(until) > new Date() ? until : null);
    }),
  );

  const profileById = new Map(
    ((profiles ?? []) as { id: string; full_name: string; username: string | null; avatar_url: string | null; bad_boy: boolean }[]).map(
      (p) => [p.id, p],
    ),
  );
  const person = (id: string | null) => {
    if (!id) return null;
    const p = profileById.get(id);
    return {
      id,
      fullName: p?.full_name ?? null,
      username: p?.username ?? null,
      avatarUrl: p ? avatarUrl(supabase, id, p.avatar_url) : null,
      ghosted: p?.bad_boy ?? false,
      bannedUntil: bannedUntil.get(id) ?? null,
      reportCount: reportsAgainst.get(id) ?? 0,
      deleted: !p,
    };
  };

  const items = await Promise.all(
    rows.map(async (report) => {
      const row = await loadTarget(supabase, report);
      const target =
        report.target_type === "profile"
          ? null
          : {
              exists: !!row,
              text: row ? String(row[TARGETS[report.target_type].textColumn] ?? "") : null,
              title: row && report.target_type !== "message" ? ((row.title as string | undefined) ?? null) : null,
              gif: (row?.gif as string | undefined) ?? null,
              images: row
                ? await signedUrls(supabase, TARGETS[report.target_type].bucket, imagePaths(report.target_type, row))
                : [],
            };
      return {
        id: report.id,
        createdAt: report.created_at,
        reason: report.reason,
        description: report.description,
        targetType: report.target_type,
        targetId: report.target_id,
        excerpt: report.target_excerpt,
        status: report.status,
        resolvedAt: report.resolved_at,
        resolution: report.resolution,
        note: report.moderator_note,
        reporter: person(report.author),
        reported: person(report.reported_profile_id),
        target,
      };
    }),
  );

  return json(200, { reports: items, openCount: openTotal ?? 0 });
}

async function deleteContent(supabase: SupabaseClient, report: ReportRow) {
  if (report.target_type === "profile" || !report.target_id) {
    throw new Error("Egy profil nem törölhető tartalomként — használd a ghost vagy a tiltás lehetőséget.");
  }
  const target = TARGETS[report.target_type];
  const row = await loadTarget(supabase, report);
  if (!row) return null; // már nincs meg: a szerző törölte, vagy egy korábbi döntés

  const { error } = await supabase.from(target.table).delete().eq("id", report.target_id);
  if (error) throw new Error(error.message);

  // A képek a sor nélkül csak elárvult fájlok lennének — de egy sikertelen
  // fájltörlés nem teszi meg nem történtté a tartalom eltávolítását.
  // Csak a szerző saját mappájából törlünk: az útvonalat a felhasználó írja a
  // sorba, így más fájljára is mutathatna.
  const paths = imagePaths(report.target_type, row).filter((path) => path.startsWith(`${row.author}/`));
  if (target.bucket && paths.length) {
    const { error: storageError } = await supabase.storage.from(target.bucket).remove(paths);
    if (storageError) console.error("moderation: image cleanup failed", storageError.message);
  }
  return String(row[target.textColumn] ?? "").slice(0, 1000);
}

async function act(body: string | null) {
  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(body || "{}");
  } catch {
    return json(400, { error: "Érvénytelen kérés." });
  }

  const reportId = Number(payload.reportId);
  const action = payload.action as ModerationAction;
  const note = str(payload.note);
  if (!Number.isInteger(reportId) || reportId <= 0) return json(400, { error: "Hiányzó bejelentés." });
  if (!ACTIONS.includes(action)) return json(400, { error: "Ismeretlen művelet." });

  const supabase = getSupabaseAdmin();
  const { data: report, error: reportError } = await supabase
    .from("reports")
    .select("*")
    .eq("id", reportId)
    .maybeSingle();
  if (reportError) return json(500, { error: reportError.message });
  if (!report) return json(404, { error: "Nincs ilyen bejelentés." });
  const r = report as ReportRow;

  const userId = r.reported_profile_id;
  const needsUser = ["remove_avatar", "ghost_user", "unghost_user", "ban_user", "unban_user"].includes(action);
  if (needsUser && !userId) {
    return json(400, { error: "A bejelentett felhasználó már nem létezik." });
  }

  let excerpt: string | null = r.target_excerpt;
  try {
    switch (action) {
      case "delete_content":
        excerpt = (await deleteContent(supabase, r)) ?? excerpt;
        break;
      case "remove_avatar": {
        const { data: profile } = await supabase
          .from("profiles")
          .select("avatar_url")
          .eq("id", userId!)
          .maybeSingle();
        const { error } = await supabase.from("profiles").update({ avatar_url: null }).eq("id", userId!);
        if (error) throw new Error(error.message);
        // The avatars bucket is public: unlinking the picture is not enough,
        // its URL would keep working. Remove the file and its thumbnail
        // (lib/functions/avatarPaths.ts names them).
        const file = profile?.avatar_url as string | null | undefined;
        if (file && !file.startsWith("http")) {
          const thumb = `thumb_${file.replace(/\.[^./]+$/, "")}.jpg`;
          const { error: storageError } = await supabase.storage
            .from("avatars")
            .remove([`${userId}/${file}`, `${userId}/${thumb}`]);
          if (storageError) console.error("moderation: avatar cleanup failed", storageError.message);
        }
        break;
      }
      case "ghost_user":
      case "unghost_user": {
        // bad_boy = true: a felhasználó és minden tartalma eltűnik a többiek
        // elől, ő maga ebből semmit nem vesz észre (lásd a bad_boy migrációt).
        const { error } = await supabase
          .from("profiles")
          .update({ bad_boy: action === "ghost_user" })
          .eq("id", userId!);
        if (error) throw new Error(error.message);
        break;
      }
      case "ban_user":
      case "unban_user": {
        // Tiltás: nem tud belépni, és a munkamenete legkésőbb a hozzáférési
        // token lejártakor (≤ 1 óra) megszűnik. A ghost mellé jár, hogy addig
        // se lássa senki.
        const { error } = await supabase.auth.admin.updateUserById(userId!, {
          ban_duration: action === "ban_user" ? BAN_FOREVER : "none",
        });
        if (error) throw new Error(error.message);
        if (action === "ban_user") {
          await supabase.from("profiles").update({ bad_boy: true }).eq("id", userId!);
        }
        break;
      }
      default:
        break;
    }
  } catch (err) {
    return json(500, { error: err instanceof Error ? err.message : "A művelet nem sikerült." });
  }

  const { error: logError } = await supabase.from("moderation_actions").insert({
    report_id: r.id,
    action,
    target_user: userId,
    target_type: r.target_type,
    target_id: r.target_id,
    target_excerpt: excerpt,
    note,
  });
  if (logError) console.error("moderation: log insert failed", logError.message);

  const nextStatus = STATUS_AFTER[action];
  if (nextStatus) {
    const closing = nextStatus !== "open";
    const update = {
      status: nextStatus,
      resolved_at: closing ? new Date().toISOString() : null,
      resolution: closing ? action : null,
      moderator_note: closing ? note : null,
    };
    // Ugyanarra a tartalomra (vagy profilra) érkezett többi nyitott bejelentés
    // is ezzel a döntéssel zárul — különben ugyanazt kellene újra eldönteni.
    let query = supabase.from("reports").update(update);
    if (closing) {
      query = query.eq("status", "open").eq("target_type", r.target_type);
      query = r.target_type === "profile"
        ? query.eq("reported_profile_id", userId!)
        : query.eq("target_id", r.target_id!);
    } else {
      query = query.eq("id", r.id);
    }
    const { error } = await query;
    if (error) return json(500, { error: error.message });
  }

  return json(200, { ok: true });
}

export const handler: Handler = async (event) => {
  if (!isAuthenticated(event.headers.cookie)) {
    return json(401, { error: "Nincs bejelentkezve." });
  }

  try {
    if (event.httpMethod === "GET") {
      const status = (event.queryStringParameters?.status ?? "open") as ReportStatus;
      if (!STATUSES.includes(status)) return json(400, { error: "Ismeretlen állapot." });
      return await list(status);
    }
    if (event.httpMethod === "POST") return await act(event.body);
    return { statusCode: 405, body: "Method Not Allowed" };
  } catch (err) {
    return json(500, { error: err instanceof Error ? err.message : "Ismeretlen szerverhiba." });
  }
};
