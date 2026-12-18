import type {
  InAppMessage,
  InAppMessageInput,
  ModerationAction,
  Report,
  ReportStatus,
  Newsletter,
  NewsletterAudience,
  NewsletterInput,
} from "./types";

export class AuthError extends Error {}

async function parseErrorBody(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data.error === "string") return data.error;
  } catch {
    // no-op — nem volt JSON body
  }
  return "Ismeretlen hiba történt.";
}

export async function login(password: string): Promise<void> {
  const res = await fetch("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ password }),
  });
  if (!res.ok) throw new Error(await parseErrorBody(res));
}

export async function logout(): Promise<void> {
  await fetch("/api/logout", { method: "POST", credentials: "same-origin" });
}

export async function fetchSession(): Promise<boolean> {
  const res = await fetch("/api/session", { credentials: "same-origin" });
  if (!res.ok) return false;
  const data = await res.json();
  return Boolean(data.authenticated);
}

export async function fetchNewsletters(): Promise<Newsletter[]> {
  const res = await fetch("/api/newsletters", { credentials: "same-origin" });
  if (res.status === 401) throw new AuthError();
  if (!res.ok) throw new Error(await parseErrorBody(res));
  const data = await res.json();
  return data.newsletters as Newsletter[];
}

/**
 * Hány címzettnek menne ki egy most indított élesküldés — a célcsoport és a
 * kivételek együtt. POST, mert a kivételek listája hosszú lehet; ettől még nem
 * ír semmit, a `count` paraméter dönti el, hogy nem létrehozás.
 */
export async function fetchRecipientCount(
  audience: NewsletterAudience,
  excluded: string[],
): Promise<number> {
  const res = await fetch(`/api/newsletters?count=${audience}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ excluded }),
  });
  if (res.status === 401) throw new AuthError();
  if (!res.ok) throw new Error(await parseErrorBody(res));
  const data = await res.json();
  return data.count as number;
}

export async function createNewsletter(input: NewsletterInput): Promise<Newsletter> {
  const res = await fetch("/api/newsletters", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(input),
  });
  if (res.status === 401) throw new AuthError();
  if (!res.ok) throw new Error(await parseErrorBody(res));
  const data = await res.json();
  return data.newsletter as Newsletter;
}

export async function fetchInAppMessage(): Promise<InAppMessage | null> {
  const res = await fetch("/api/in-app-messages", { credentials: "same-origin" });
  if (res.status === 401) throw new AuthError();
  if (!res.ok) throw new Error(await parseErrorBody(res));
  const data = await res.json();
  return (data.message ?? null) as InAppMessage | null;
}

/** Új sort ír — az app minden felhasználónál automatikusan feldobja. */
export async function createInAppMessage(input: InAppMessageInput): Promise<InAppMessage> {
  const res = await fetch("/api/in-app-messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(input),
  });
  if (res.status === 401) throw new AuthError();
  if (!res.ok) throw new Error(await parseErrorBody(res));
  const data = await res.json();
  return data.message as InAppMessage;
}

export async function fetchReports(status: ReportStatus): Promise<{ reports: Report[]; openCount: number }> {
  const res = await fetch(`/api/moderation?status=${status}`, { credentials: "same-origin" });
  if (res.status === 401) throw new AuthError();
  if (!res.ok) throw new Error(await parseErrorBody(res));
  return (await res.json()) as { reports: Report[]; openCount: number };
}

export async function moderate(reportId: number, action: ModerationAction, note: string): Promise<void> {
  const res = await fetch("/api/moderation", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ reportId, action, note }),
  });
  if (res.status === 401) throw new AuthError();
  if (!res.ok) throw new Error(await parseErrorBody(res));
}
