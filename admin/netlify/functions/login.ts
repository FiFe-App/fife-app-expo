import type { Handler, HandlerResponse } from "@netlify/functions";
import { createSessionCookie, passwordMatches } from "./_lib/auth";
import {
  WINDOW_MS,
  clearFailures,
  clientIp,
  isAllowlisted,
  isBanned,
  isOverloaded,
  recordFailure,
} from "./_lib/rateLimit";
import { getSupabaseAdmin } from "./_lib/supabase";

function json(statusCode: number, body: unknown, headers: Record<string, string> = {}): HandlerResponse {
  return {
    statusCode,
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  };
}

const banned = () => json(403, { error: "Túl sok sikertelen próbálkozás miatt ez az IP cím ki van tiltva." });

export const handler: Handler = async (event): Promise<HandlerResponse> => {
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

  const ip = clientIp(event);

  let supabase: ReturnType<typeof getSupabaseAdmin>;
  try {
    supabase = getSupabaseAdmin();
  } catch (err) {
    // Hiányzó env változó: ez pontos hibaüzenetet érdemel.
    return json(500, { error: err instanceof Error ? err.message : "Szerverhiba." });
  }

  try {
    // Kitiltott IP-nél a jelszót meg sem nézzük, különben a tiltás mellett is
    // folytatható lenne a találgatás.
    if (!isAllowlisted(ip) && (await isBanned(supabase, ip))) return banned();
    if (!isAllowlisted(ip) && (await isOverloaded(supabase))) {
      return json(
        429,
        { error: "Túl sok sikertelen próbálkozás. Várj 15 percet." },
        { "Retry-After": String(WINDOW_MS / 1000) },
      );
    }

    if (!passwordMatches(password)) {
      if (await recordFailure(supabase, ip)) return banned();
      return json(401, { error: "Hibás jelszó." });
    }
  } catch (err) {
    // Ha a számlálás nem megy, nem engedünk korlátlan próbálkozást. Az admin
    // Supabase nélkül amúgy sem használható.
    console.error("admin login: rate limit check failed:", err);
    return json(503, { error: "A bejelentkezés most nem elérhető, próbáld újra később." });
  }

  // A jó jelszó után a takarítás hibája már nem ok az elutasításra.
  try {
    await clearFailures(supabase, ip);
  } catch (err) {
    console.error("admin login: clearing failures failed:", err);
  }

  return json(200, { ok: true }, { "Set-Cookie": createSessionCookie() });
};
