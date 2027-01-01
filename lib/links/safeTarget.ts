/**
 * Where a button or a link written by someone else (an in-app message, a
 * newsletter) may lead: a page of the app, or a web, mail or phone link.
 * Anything else — javascript:, data:, "//host" that only looks like a path — is
 * not opened: on the web app a javascript: link would run code.
 */
export function isSafeTarget(url: string): boolean {
  const target = url.trim();
  return /^\/(?!\/)/.test(target) || /^(https?:\/\/|mailto:|tel:)/i.test(target);
}
