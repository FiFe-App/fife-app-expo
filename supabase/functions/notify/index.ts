// Setup type definitions for built-in Supabase Runtime APIs
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6";
import {
  buzinessRecommendationHtml,
  commentHtml,
  escapeHtml,
  htmlToText,
  messageHtml,
  newsletterHtml,
  profileRecommendationHtml,
} from "../_shared/email.ts";
import { isServiceRoleRequest } from "../_shared/auth.ts";
import { unsubscribeUrl } from "../_shared/unsubscribe.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL") || Deno.env.get("EXPO_PUBLIC_SUPABASE_URL") || "";
const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

// Rackhost SMTP config (set via supabase secrets)
const smtpHost = Deno.env.get("SMTP_HOST") || "";
const smtpPort = parseInt(Deno.env.get("SMTP_PORT") || "465");
const smtpUser = Deno.env.get("SMTP_USER") || "";
const smtpPass = Deno.env.get("SMTP_PASS") || "";
const smtpFrom = Deno.env.get("SMTP_FROM") || smtpUser;
const expoAccessToken = Deno.env.get("EXPO_ACCESS_TOKEN") || "";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type PushOptions = {
  /** Shown in bold above the text. Defaults to the app's name. */
  title?: string;
  /**
   * Notifications that share a tag stack into one: on Android the app's
   * notification module uses it as the notification's id, so a newer one
   * replaces the older one in the tray instead of piling up beside it.
   * One per conversation: "chat-<sender id>", "group-<group id>".
   */
  tag?: string;
};

async function sendPushNotification(
  pushToken: string,
  message: string,
  data?: Record<string, unknown>,
  options: PushOptions = {},
) {
  if (!pushToken) {
    console.log("No push token, skipping push notification");
    return;
  }
  const body: Record<string, unknown> = {
    to: pushToken,
    title: options.title || "FiFe App",
    body: message,
    sound: "default",
  };
  if (data) body.data = data;
  if (options.tag) body.tag = options.tag;
  
  const res = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: {
      "Authorization": "Bearer "+expoAccessToken,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
  });
  const result = await res.json();
  console.log("Expo Push response:", result);
  return result;
}

// Pooled transporter: a newsletter run sends hundreds of mails and must not
// open a fresh SMTP connection per recipient.
//
// Defaults are deliberately timid. Shared SMTP hosts cap both the number of
// simultaneous connections from one IP and the number of messages a mailbox may
// send per hour, and the edge runtime's outbound IP is shared with other
// tenants — so "too many connections from <ip>" can be triggered by traffic
// that is not even ours. One connection, reused, is the setting that cannot
// provoke it.
//
// The rate limiter is off unless configured, because the only correct value is
// the one the mail provider will state. Set SMTP_RATE_LIMIT/SMTP_RATE_DELTA_MS
// from their answer before any bulk send.
const smtpMaxConnections = parseInt(Deno.env.get("SMTP_MAX_CONNECTIONS") || "1");
const smtpRateLimit = parseInt(Deno.env.get("SMTP_RATE_LIMIT") || "0");
const smtpRateDeltaMs = parseInt(Deno.env.get("SMTP_RATE_DELTA_MS") || "60000");

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass },
      pool: true,
      maxConnections: smtpMaxConnections,
      maxMessages: 100,
      ...(smtpRateLimit > 0 ? { rateLimit: smtpRateLimit, rateDelta: smtpRateDeltaMs } : {}),
    });
  }
  return transporter;
}

/**
 * A 4xx SMTP reply means "not now", not "never" — a rate limit, a busy mailbox,
 * a refused connection. Retrying one of these is the difference between a
 * recipient who gets the mail a few seconds late and one who never gets it.
 * 5xx replies are permanent (no such mailbox) and must not be retried.
 */
function isTransientSmtpError(err: unknown): boolean {
  const responseCode = (err as { responseCode?: number } | null)?.responseCode;
  if (typeof responseCode === "number") return responseCode >= 400 && responseCode < 500;
  const code = (err as { code?: string } | null)?.code;
  return code === "ECONNECTION" || code === "ETIMEDOUT" || code === "ESOCKET" ||
    code === "EAI_AGAIN" || code === "ECONNRESET";
}

let smtpConfigLogged = false;

/**
 * Logged once per worker, before the first send.
 *
 * The From address rides on every outgoing mail, so it is not a secret — and it
 * is the first thing to check when SMTP accepts a message that then never
 * arrives, since a From that the sending host is not authorised for fails
 * SPF/DKIM alignment at the receiver. Note especially whether it came from
 * SMTP_FROM or fell back to SMTP_USER.
 */
function logSmtpConfigOnce() {
  if (smtpConfigLogged) return;
  smtpConfigLogged = true;
  console.log(
    `SMTP config: host=${smtpHost || "(unset)"} port=${smtpPort} secure=${smtpPort === 465} ` +
      `from=${smtpFrom || "(unset)"} ` +
      (Deno.env.get("SMTP_FROM") ? "(from SMTP_FROM)" : "(SMTP_FROM unset — fell back to SMTP_USER)"),
  );
}

async function sendEmailNotification(
  email: string,
  subject: string,
  html: string,
  headers?: Record<string, string>,
) {
  // Throws rather than returns: a newsletter run counts every settled send as
  // delivered, so returning quietly here would mark the whole issue "sent"
  // without a single mail having left the function.
  if (!smtpHost || !smtpUser || !smtpPass) {
    throw new Error("Missing SMTP credentials — set SMTP_HOST, SMTP_USER and SMTP_PASS");
  }
  if (!smtpFrom.includes("@")) {
    throw new Error(`SMTP_FROM is not an email address: "${smtpFrom}"`);
  }
  logSmtpConfigOnce();

  const info = await getTransporter().sendMail({
    from: smtpFrom,
    to: email,
    subject,
    html,
    // multipart/alternative: an HTML-only bulk mail filters badly.
    text: htmlToText(html),
    ...(headers ? { headers } : {}),
  });

  // sendMail only rejects when *every* recipient was refused, so a partial
  // refusal has to be turned into an error by hand.
  if (info.rejected?.length) {
    throw new Error(
      `SMTP rejected ${info.rejected.join(", ")}: ${info.response || "no response"}`,
    );
  }

  // Log the server's own answer. "Email sent" on its own says only that nothing
  // threw; the queue id below is what identifies the message to the mail
  // provider when it was accepted here but never arrived.
  console.log(
    `Email sent to ${email} from ${info.envelope?.from ?? smtpFrom} — ` +
      `${info.response || "(no response)"} messageId=${info.messageId || "?"}`,
  );
}

/** Transactional notifications must never fail the whole webhook on an SMTP error. */
async function sendEmailNotificationSafe(email: string, subject: string, html: string) {
  try {
    await sendEmailNotification(email, subject, html);
  } catch (err) {
    console.error("SMTP error:", err);
  }
}

/**
 * Whether either of two users has blocked the other. Someone who was blocked
 * must not be able to reach the person who blocked them through a push or an
 * email, whatever they do: message, comment on their biznisz or request, or
 * recommend them.
 */
async function isBlockedEitherWay(
  supabase: ReturnType<typeof createClient>,
  a: string,
  b: string,
): Promise<boolean> {
  const { count } = await supabase
    .from("blocked_users")
    .select("id", { count: "exact", head: true })
    .or(`and(blocker_id.eq.${a},blocked_id.eq.${b}),and(blocker_id.eq.${b},blocked_id.eq.${a})`);
  return !!count && count > 0;
}

async function getNotificationPrefs(supabase: ReturnType<typeof createClient>, userId: string) {
  const { data } = await supabase.rpc("get_notification_prefs_for", { user_id: userId });
  console.log(data);
  return data?.[0] ?? { notify_push: true, notify_email: false, email: null, push_token: null, full_name: null };
}

async function sendNotification(
  supabase: ReturnType<typeof createClient>,
  targetUserId: string,
  message: string,
  options: {
    subject?: string;
    htmlBuilder?: (recipientName: string | null) => string;
    data?: Record<string, unknown>;
    /** Skip the email channel (e.g. busy group chats, where mail would be spam). */
    pushOnly?: boolean;
    /** Push title and stacking; see PushOptions. */
    push?: PushOptions;
  } = {},
) {
  const prefs = await getNotificationPrefs(supabase, targetUserId);
  console.log("user prefs:", prefs);

  const promises: Promise<unknown>[] = [];
  if (prefs.notify_push && prefs.push_token) {
    promises.push(sendPushNotification(prefs.push_token, message, options.data, options.push));
  }
  if (!options.pushOnly && prefs.notify_email && prefs.email) {
    const html = options.htmlBuilder
      ? options.htmlBuilder(prefs.full_name ?? null)
      : `<p>${escapeHtml(message)}</p>`;
    promises.push(sendEmailNotificationSafe(prefs.email, options.subject || "FiFe értesítés", html));
  }
  if (promises.length === 0) {
    console.log(`User ${targetUserId} has all notifications disabled or missing tokens`);
    return;
  }
  await Promise.all(promises);
}

// Group chat push notifications are built but not live yet.
// TODO: flip to true together with enabling the on_group_chat_message_created
// trigger (see supabase/migrations/20260925120000_add_group_chats.sql).
const GROUP_CHAT_NOTIFICATIONS_ENABLED = false;

// A member gets at most one push per group within this window, so a lively
// conversation doesn't buzz everyone's phone for every line.
const GROUP_CHAT_NOTIFY_WINDOW_MS = 10 * 60 * 1000;

async function notifyGroupChatMembers(
  supabase: ReturnType<typeof createClient>,
  record: { id: number; group_id: string; author: string; text: string; created_at: string; gif?: string | null },
) {
  const [groupRes, authorRes, membersRes] = await Promise.all([
    supabase.from("group_chats").select("title").eq("id", record.group_id).maybeSingle(),
    supabase.from("profiles").select("full_name").eq("id", record.author).maybeSingle(),
    supabase
      .from("group_chat_members")
      .select("user_id")
      .eq("group_id", record.group_id)
      .neq("user_id", record.author),
  ]);

  const groupTitle = groupRes.data?.title || "Csoport";
  const senderName = authorRes.data?.full_name || "Valaki";
  const members = (membersRes.data ?? []) as { user_id: string }[];
  if (members.length === 0) return;

  // Rate limit per group: if there already was a message in the window before
  // this one, members were notified recently enough.
  const cutoff = new Date(
    new Date(record.created_at).getTime() - GROUP_CHAT_NOTIFY_WINDOW_MS,
  ).toISOString();
  const { count } = await supabase
    .from("group_chat_messages")
    .select("id", { count: "exact", head: true })
    .eq("group_id", record.group_id)
    .gt("created_at", cutoff)
    .lt("created_at", record.created_at)
    .limit(1);
  if (count && count > 0) {
    console.log(`Rate-limited: group chat notification skipped for ${record.group_id}`);
    return;
  }

  const preview = (record.text || "").slice(0, 100) || (record.gif ? "GIF-et küldött" : "Új üzenet");
  const message = `${senderName}: ${preview}`;
  await Promise.all(
    members.map((m) =>
      sendNotification(supabase, m.user_id, message, {
        pushOnly: true,
        data: { url: `/group/${record.group_id}` },
        push: { title: groupTitle, tag: `group-${record.group_id}` },
      }).catch((err) => console.error(`Group notify failed for ${m.user_id}:`, err)),
    ),
  );
}

type NewsletterRecord = {
  id: number;
  subject: string;
  title: string | null;
  body: string;
  cta_label: string | null;
  cta_url: string | null;
  recipients: string[] | null;
  /** 'subscribers' (opt-ins) or 'all' (every registered user). See the audience column. */
  audience: string | null;
  /** Addresses to skip for this issue only, whatever the audience says. */
  excluded: string[] | null;
  status: string;
};

// Sent in small batches so one bad address can't stall the run and so we stay
// under the SMTP provider's rate limit.
const NEWSLETTER_BATCH_SIZE = parseInt(Deno.env.get("NEWSLETTER_BATCH_SIZE") || "10");
const NEWSLETTER_BATCH_DELAY_MS = parseInt(Deno.env.get("NEWSLETTER_BATCH_DELAY_MS") || "1000");
// Retries apply only to temporary SMTP replies — see isTransientSmtpError.
const NEWSLETTER_MAX_RETRIES = parseInt(Deno.env.get("NEWSLETTER_MAX_RETRIES") || "2");
const NEWSLETTER_RETRY_DELAY_MS = parseInt(Deno.env.get("NEWSLETTER_RETRY_DELAY_MS") || "5000");

async function sendNewsletter(
  supabase: ReturnType<typeof createClient>,
  record: NewsletterRecord,
) {
  // Guard against re-sends: only a freshly inserted, still-pending row is sent.
  const { data: claimed, error: claimError } = await supabase
    .from("newsletters")
    .update({ status: "sending" })
    .eq("id", record.id)
    .eq("status", "pending")
    .select("id");

  if (claimError) {
    // Runs detached in waitUntil — log and stop rather than reject unhandled.
    console.error(`Newsletter ${record.id}: could not claim row:`, claimError);
    return;
  }
  if (!claimed || claimed.length === 0) {
    console.log(`Newsletter ${record.id} is not pending — skipping`);
    return;
  }

  try {
    const explicit = record.recipients?.filter((e) => e && e.trim() !== "") ?? [];
    // Anything but an exact "all" is treated as the opt-in audience, so a webhook
    // replayed from a payload that predates the column still sends to subscribers.
    const audience = record.audience === "all" ? "all" : "subscribers";
    // Resolved server-side alongside the audience so the count the admin showed
    // before sending and the list walked here cannot disagree.
    const excluded = record.excluded?.filter((e) => e && e.trim() !== "") ?? [];
    const { data: recipients, error } = await supabase.rpc("get_newsletter_recipients", {
      p_emails: explicit.length > 0 ? explicit : null,
      p_audience: audience,
      p_exclude: excluded.length > 0 ? excluded : null,
    });
    if (error) throw error;

    const list = (recipients ?? []) as { email: string; full_name: string | null }[];
    // Name the audience: a small number here is the difference between "the send
    // failed" and "the opt-in list really is that small", and the log is where
    // that question gets answered.
    console.log(
      `Newsletter ${record.id}: ${list.length} recipient(s)`,
      explicit.length > 0
        ? "(explicit list)"
        : audience === "all"
          ? "(every registered user)"
          : "(newsletter subscribers only)",
      excluded.length > 0 ? `— ${excluded.length} exception(s) applied` : "",
    );

    let sent = 0;
    let failed = 0;
    const failures: string[] = [];
    // Per-address, not just counts: after a run that stops halfway there has to
    // be a way to send the remainder without mailing the delivered ones twice.
    const sentRecipients: string[] = [];
    const failedRecipients: string[] = [];

    /** Written after every batch, so a run killed mid-flight still says how far it got. */
    const checkpoint = async () => {
      const { error: checkpointError } = await supabase
        .from("newsletters")
        .update({
          sent_count: sent,
          failed_count: failed,
          sent_recipients: sentRecipients,
          failed_recipients: failedRecipients,
        })
        .eq("id", record.id);
      // A failed checkpoint costs progress information, not delivery — log it
      // and keep sending rather than abandoning the run.
      if (checkpointError) {
        console.error(`Newsletter ${record.id}: checkpoint failed:`, checkpointError);
      }
    };

    const sendOne = async (recipient: { email: string; full_name: string | null }) => {
      const url = await unsubscribeUrl(recipient.email);
      // One retry per transient reply, backing off. The provider's rate limit
      // is the thing being waited out, so the pause is generous relative to the
      // per-message cost.
      for (let attempt = 0; ; attempt++) {
        try {
          await sendEmailNotification(
            recipient.email,
            record.subject,
            newsletterHtml(recipient.full_name, record, url),
            {
              // RFC 8058 — lets Gmail/Outlook show a native unsubscribe button.
              "List-Unsubscribe": `<${url}>`,
              "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
            },
          );
          return;
        } catch (err) {
          if (attempt >= NEWSLETTER_MAX_RETRIES || !isTransientSmtpError(err)) throw err;
          const backoff = NEWSLETTER_RETRY_DELAY_MS * (attempt + 1);
          console.log(
            `Newsletter ${record.id}: ${recipient.email} got a temporary error, ` +
              `retrying in ${backoff}ms (attempt ${attempt + 2}) — ${String(err)}`,
          );
          await new Promise((resolve) => setTimeout(resolve, backoff));
        }
      }
    };

    for (let i = 0; i < list.length; i += NEWSLETTER_BATCH_SIZE) {
      const batch = list.slice(i, i + NEWSLETTER_BATCH_SIZE);
      const results = await Promise.allSettled(batch.map(sendOne));

      results.forEach((result, index) => {
        const email = batch[index].email;
        if (result.status === "fulfilled") {
          sent++;
          sentRecipients.push(email);
        } else {
          failed++;
          failedRecipients.push(email);
          failures.push(String(result.reason));
          console.error(`Newsletter send failed for ${email}:`, result.reason);
        }
      });

      await checkpoint();

      if (i + NEWSLETTER_BATCH_SIZE < list.length && NEWSLETTER_BATCH_DELAY_MS > 0) {
        await new Promise((resolve) => setTimeout(resolve, NEWSLETTER_BATCH_DELAY_MS));
      }
    }

    await supabase
      .from("newsletters")
      .update({
        sent_recipients: sentRecipients,
        failed_recipients: failedRecipients,
        status: "sent",
        sent_count: sent,
        failed_count: failed,
        // Without this, why a send failed lives only in the edge logs, which
        // roll off long before anyone asks why an issue underdelivered.
        error: failures.length > 0
          ? [...new Set(failures)].join("\n").slice(0, 2000)
          : null,
        sent_at: new Date().toISOString(),
      })
      .eq("id", record.id);

    console.log(`Newsletter ${record.id} done: ${sent} sent, ${failed} failed`);
  } catch (err) {
    console.error(`Newsletter ${record.id} failed:`, err);
    await supabase
      .from("newsletters")
      .update({ status: "failed", error: String(err) })
      .eq("id", record.id);
  }
}

// Operator alerts (new reports, new sign-ups). The recipient is configuration,
// not a user row: ADMIN_NOTIFY_EMAIL gets a mail, and ADMIN_USER_ID — if the
// operator also has the app — gets a push through their own notification prefs.
const adminNotifyEmail = Deno.env.get("ADMIN_NOTIFY_EMAIL") || "";
const adminUserId = Deno.env.get("ADMIN_USER_ID") || "";

async function notifyAdmin(
  supabase: ReturnType<typeof createClient>,
  subject: string,
  lines: Array<[label: string, value: string | null | undefined]>,
  data?: Record<string, unknown>,
) {
  if (!adminNotifyEmail && !adminUserId) {
    console.log("Admin alert skipped — set ADMIN_NOTIFY_EMAIL (and/or ADMIN_USER_ID)");
    return;
  }
  const rows = lines.filter(([, v]) => v);
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#363024;">
    <h2 style="margin:0 0 16px 0;">${escapeHtml(subject)}</h2>
    ${rows
      .map(([k, v]) => `<p style="margin:0 0 8px 0;"><strong>${escapeHtml(k)}:</strong> ${escapeHtml(String(v))}</p>`)
      .join("")}
  </div>`;

  const jobs: Promise<unknown>[] = [];
  if (adminNotifyEmail) jobs.push(sendEmailNotificationSafe(adminNotifyEmail, subject, html));
  if (adminUserId) {
    const prefs = await getNotificationPrefs(supabase, adminUserId);
    if (prefs.notify_push && prefs.push_token) {
      jobs.push(sendPushNotification(prefs.push_token, subject, data));
    }
  }
  await Promise.all(jobs);
}

const REPORT_TARGET_LABELS: Record<string, string> = {
  profile: "profil",
  message: "üzenet",
  group_message: "csoportos üzenet",
  biznisz: "biznisz",
  comment: "komment",
  request: "kérés",
};

async function notifyAdminOfReport(supabase: ReturnType<typeof createClient>, record: Record<string, any>) {
  const ids = [record.author, record.reported_profile_id].filter(Boolean);
  const { data: people } = await supabase.from("profiles").select("id, full_name").in("id", ids);
  const nameOf = (id?: string) => people?.find((p: { id: string }) => p.id === id)?.full_name || id || "ismeretlen";
  const targetType = record.target_type || "profile";
  const targetLabel = REPORT_TARGET_LABELS[targetType] || targetType;

  await notifyAdmin(
    supabase,
    `Új feljelentés: ${record.reported_profile_id ? nameOf(record.reported_profile_id) : targetLabel}`,
    [
      ["Feljelentő", nameOf(record.author)],
      ["Feljelentett felhasználó", record.reported_profile_id ? nameOf(record.reported_profile_id) : null],
      ["Mit", targetLabel + (record.target_id ? ` (#${record.target_id})` : "")],
      ["Ok", record.reason],
      ["Leírás", record.description],
      ["Tartalom", record.target_excerpt],
      // Set ADMIN_PANEL_URL (e.g. https://admin.example) to get a link to the
      // moderation page, where the report can be acted on.
      ["Moderálás", Deno.env.get("ADMIN_PANEL_URL") || null],
    ],
    { url: record.reported_profile_id ? `/user/${record.reported_profile_id}` : "/" },
  );
}

// A block is a moderation signal (App Store guideline 1.2): the operator sees
// who blocked whom, so a user that several people block can be looked at.
async function notifyAdminOfBlock(supabase: ReturnType<typeof createClient>, record: Record<string, any>) {
  const ids = [record.blocker_id, record.blocked_id].filter(Boolean);
  const { data: people } = await supabase.from("profiles").select("id, full_name").in("id", ids);
  const nameOf = (id?: string) => people?.find((p: { id: string }) => p.id === id)?.full_name || id || "ismeretlen";

  await notifyAdmin(
    supabase,
    `Letiltás: ${nameOf(record.blocked_id)}`,
    [
      ["Letiltó", nameOf(record.blocker_id)],
      ["Letiltott felhasználó", nameOf(record.blocked_id)],
    ],
    { url: `/user/${record.blocked_id}` },
  );
}

async function notifyAdminOfSignup(supabase: ReturnType<typeof createClient>, record: Record<string, any>) {
  // profiles has no email column; it lives on the auth user.
  const { data } = await supabase.auth.admin.getUserById(record.id);
  await notifyAdmin(
    supabase,
    "Új regisztráció",
    [
      ["Név", record.full_name],
      ["Felhasználónév", record.username],
      ["Email", data?.user?.email],
    ],
    { url: `/user/${record.id}` },
  );
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // This function sends push notifications and emails to arbitrary users, so it
  // must only be reachable by the database trigger, which posts with the service
  // role key. Without this check the public anon key is enough to spoof any
  // notification to any user.
  if (!supabaseServiceRoleKey) {
    console.error("Missing SUPABASE_SERVICE_ROLE_KEY");
    return new Response(JSON.stringify({ error: "Server configuration error" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
  if (!isServiceRoleRequest(req, supabaseServiceRoleKey)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 401,
    });
  }

  const payload = await req.json();

  const { table, record } = payload;

  if (!record) {
    return new Response(JSON.stringify({ error: "Invalid payload" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }

  const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

  try {
    if (table === "newsletters") {
      // A newsletter run can take minutes — answer the webhook right away and
      // keep sending in the background so pg_net doesn't time out on us.
      const task = sendNewsletter(supabase, record as NewsletterRecord);
      if (typeof EdgeRuntime !== "undefined" && EdgeRuntime.waitUntil) {
        EdgeRuntime.waitUntil(task);
      } else {
        await task;
      }
      return new Response(JSON.stringify({ ok: true, queued: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } else if (table === "buzinessRecommendations") {
      // Fetch the author's name and the buziness owner + title
      const [authorRes, buzinessRes] = await Promise.all([
        supabase.from("profiles").select("full_name").eq("id", record.author).maybeSingle(),
        supabase.from("buziness").select("author, title").eq("id", record.buziness_id).maybeSingle(),
      ]);
      const authorName = authorRes.data?.full_name || "Valaki";
      const buziness = buzinessRes.data;
      if (buziness && buziness.author !== record.author && !(await isBlockedEitherWay(supabase, buziness.author, record.author))) {
        const buzinessTitle = buziness.title?.split(" $ ")[0] || "bizniszedet";
        const message = `${authorName} ajánlja a ${buzinessTitle} bizniszedet!`;
        await sendNotification(supabase, buziness.author, message, {
          subject: `${authorName} ajánlja a bizniszedet!`,
          htmlBuilder: (name) => buzinessRecommendationHtml(name, authorName, buzinessTitle, record.buziness_id),
          data: { url: `/biznisz/${record.buziness_id}` },
        });
      }
    } else if (table === "profileRecommendations") {
      // Fetch the author's name
      const authorRes = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", record.author)
        .maybeSingle();
      const authorName = authorRes.data?.full_name || "Valaki";
      if (
        record.profile_id &&
        record.profile_id !== record.author &&
        !(await isBlockedEitherWay(supabase, record.profile_id, record.author))
      ) {
        const message = `${authorName} megbízhatónak jelölt!`;
        await sendNotification(supabase, record.profile_id, message, {
          subject: `${authorName} megbízhatónak jelölt!`,
          htmlBuilder: (name) => profileRecommendationHtml(name, authorName, record.author),
          // The recommender's profile, like the email: "look at who it was, and return the favour".
          data: { url: `/user/${record.author}` },
        });
      }
    } else if (table === "comments") {
      // key format: "buziness/{id}"
      const key: string = record.key || "";
      if (key.startsWith("buziness/")) {
        const buzinessId = key.replace("buziness/", "");
        const [authorRes, buzinessRes] = await Promise.all([
          supabase.from("profiles").select("full_name").eq("id", record.author).maybeSingle(),
          supabase.from("buziness").select("author, title").eq("id", buzinessId).maybeSingle(),
        ]);
        const authorName = authorRes.data?.full_name || "Valaki";
        const buziness = buzinessRes.data;
        if (buziness && buziness.author !== record.author && !(await isBlockedEitherWay(supabase, buziness.author, record.author))) {
          const buzinessTitle = buziness.title?.split(" $ ")[0] || "bizniszedhez";
          const message = `${authorName} kommentet írt a ${buzinessTitle} bizniszedhez!`;
          await sendNotification(supabase, buziness.author, message, {
            subject: `${authorName} kommentet írt a bizniszedhez!`,
            htmlBuilder: (name) => commentHtml(name, authorName, buzinessTitle, buzinessId),
            data: { url: `/biznisz/${buzinessId}` },
          });
        }
      } else if (key.startsWith("request/")) {
        // A comment under a kérés: tell its author. Push only, no email — a busy request can
        // collect many comments and there is no email template for this one.
        const requestId = key.replace("request/", "");
        const [authorRes, requestRes] = await Promise.all([
          supabase.from("profiles").select("full_name").eq("id", record.author).maybeSingle(),
          supabase.from("requests").select("author, title").eq("id", requestId).maybeSingle(),
        ]);
        const authorName = authorRes.data?.full_name || "Valaki";
        const request = requestRes.data;
        if (request && request.author !== record.author && !(await isBlockedEitherWay(supabase, request.author, record.author))) {
          await sendNotification(
            supabase,
            request.author,
            `${authorName} hozzászólt a kérésedhez: ${request.title}`,
            { pushOnly: true, data: { url: `/kerelmek/${requestId}` } },
          );
        }
      }
    } else if (table === "reports") {
      await notifyAdminOfReport(supabase, record);
    } else if (table === "blocked_users") {
      await notifyAdminOfBlock(supabase, record);
    } else if (table === "profiles") {
      await notifyAdminOfSignup(supabase, record);
    } else if (table === "group_chat_messages") {
      if (!GROUP_CHAT_NOTIFICATIONS_ENABLED) {
        console.log("Group chat notifications are disabled — skipping");
      } else {
        await notifyGroupChatMembers(supabase, record);
      }
    } else if (table === "messages") {
      // Notify recipient of a new message, rate-limited to 1 per 60s per sender→recipient pair
      if (typeof record.text === "string" && record.text.startsWith("heart-")) {
        // Heart reactions are stored as message rows but aren't real messages — skip
      } else if (!record.to || record.to === record.author) {
        // No recipient or self-message — skip
      } else {
        // Rate-limit: check if there's another message from same author→to within
        // the last 60s. The window is anchored to server time and excludes this row
        // by id — created_at is client-writable, so it can't be trusted here.
        const cutoff = new Date(Date.now() - 60_000).toISOString();
        const [{ count }, { count: blockedCount }] = await Promise.all([
          supabase
            .from("messages")
            .select("id", { count: "exact", head: true })
            .eq("author", record.author)
            .eq("to", record.to)
            .gt("created_at", cutoff)
            .neq("id", record.id)
            .limit(1),
          supabase
            .from("blocked_users")
            .select("id", { count: "exact", head: true })
            .or(
              `and(blocker_id.eq.${record.to},blocked_id.eq.${record.author}),` +
                `and(blocker_id.eq.${record.author},blocked_id.eq.${record.to})`,
            ),
        ]);

        if (blockedCount && blockedCount > 0) {
          console.log(`Blocked: message notification skipped for ${record.author} → ${record.to}`);
        } else if (count && count > 0) {
          console.log(`Rate-limited: message notification skipped for ${record.author} → ${record.to}`);
        } else {
          const authorRes = await supabase
            .from("profiles")
            .select("full_name")
            .eq("id", record.author)
            .maybeSingle();
          const senderName = authorRes.data?.full_name || "Valaki";
          const imageCount = Array.isArray(record.images) && record.images.length > 0
            ? record.images.length
            : record.image ? 1 : 0;
          const preview =
            (record.text || "").slice(0, 100) ||
            (record.gif
              ? "GIF-et küldött"
              : imageCount > 1
                ? `📷 ${imageCount} képet küldött`
                : imageCount === 1
                  ? "📷 Képet küldött"
                  : "");
          // The sender's name is the title, so every notification of one
          // conversation looks the same and stacks under the same tag.
          await sendNotification(supabase, record.to, preview || "Új üzenet", {
            subject: `${senderName} üzenetet küldött!`,
            htmlBuilder: (name) => messageHtml(name, senderName, record.author, preview),
            data: { url: `/chat/${record.author}` },
            push: { title: senderName, tag: `chat-${record.author}` },
          });
        }
      }
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Error in notify function:", err);
    return new Response(JSON.stringify({ error: String(err) }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
