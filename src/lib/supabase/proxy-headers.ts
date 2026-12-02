/**
 * Request headers the proxy sets after checking the session (src/lib/supabase/proxy.ts), read
 * by requireUser() so a request checks the session with Supabase only once.
 */
export const PROXY_AUTH_HEADER = "x-lift-log-auth";
export const PROXY_USER_HEADER = "x-lift-log-user";
export const PROXY_EMAIL_HEADER = "x-lift-log-email";
/** Which session the proxy checked, so a page can tell when a server action changed it since. */
export const PROXY_SESSION_HEADER = "x-lift-log-session";

/**
 * A short fingerprint of the Supabase session cookies (FNV-1a). Not a secret: it only tells
 * whether the session cookies are still the ones the proxy checked.
 */
export function sessionFingerprint(cookies: { name: string; value: string }[]): string {
  const text = cookies
    .filter((c) => c.name.startsWith("sb-"))
    .map((c) => `${c.name}=${c.value}`)
    .sort()
    .join(";");
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `${text.length}.${hash.toString(16)}`;
}
