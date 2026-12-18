import type { Handler } from "@netlify/functions";
import { createHash } from "node:crypto";
import { createSessionCookie, passwordMatches } from "./_lib/auth";
import { getSupabaseAdmin } from "./_lib/supabase";

// Brute force ellen: 15 percen belül egy címről legfeljebb 5, összesen
// legfeljebb 30 hibás próbálkozás. A számlálás a Supabase-ben él
// (admin_login_attempts), mert a Netlify function két hívás között nem emlékszik.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES_PER_CLIENT = 5;
const MAX_FAILURES_TOTAL = 30;

const json = (statusCode: number, body: unknown, headers: Record<string, string> = {}) => ({
  statusCode,
  headers: { "Content-Type": "application/json", ...headers },
  body: JSON.stringify(body),
});

export const handler: Handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  let password = "";
  try {
    const body = JSON.parse(event.body || "{}");
    password = typeof body.password === "string" ? body.password : "";
  } catch {
    return json(400, { error: "Érvénytelen kérés." });
  }

  // A Netlify által beállított fejléc, a kliens nem tudja felülírni.
  const client =
    event.headers["x-nf-client-connection-ip"] || event.headers["client-ip"] || "unknown";
  const clientHash = createHash("sha256").update(client).digest("hex");
  const since = new Date(Date.now() - WINDOW_MS).toISOString();

  let supabase: ReturnType<typeof getSupabaseAdmin>;
  try {
    supabase = getSupabaseAdmin();
  } catch (err) {
    return json(500, { error: err instanceof Error ? err.message : "Szerverhiba." });
  }

  const [mine, all] = await Promise.all([
    supabase
      .from("admin_login_attempts")
      .select("id", { count: "exact", head: true })
      .eq("client_hash", clientHash)
      .gt("created_at", since),
    supabase
      .from("admin_login_attempts")
      .select("id", { count: "exact", head: true })
      .gt("created_at", since),
  ]);
  // Ha a számlálás nem megy, nem engedünk korlátlan próbálkozást.
  if (mine.error || all.error) {
    return json(503, { error: "A bejelentkezés most nem elérhető, próbáld újra később." });
  }
  if ((mine.count ?? 0) >= MAX_FAILURES_PER_CLIENT || (all.count ?? 0) >= MAX_FAILURES_TOTAL) {
    return json(
      429,
      { error: "Túl sok sikertelen próbálkozás. Várj 15 percet." },
      { "Retry-After": String(WINDOW_MS / 1000) },
    );
  }

  if (!passwordMatches(password)) {
    await supabase.from("admin_login_attempts").insert({ client_hash: clientHash });
    // A régi sorok nem kellenek a számláláshoz.
    await supabase
      .from("admin_login_attempts")
      .delete()
      .lt("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
    return json(401, { error: "Hibás jelszó." });
  }

  return json(200, { ok: true }, { "Set-Cookie": createSessionCookie() });
};
