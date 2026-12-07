/**
 * Demo session handling. Uses Web Crypto so the same code runs in the proxy
 * and in route handlers.
 *
 * - The session cookie is httpOnly, SameSite=Lax and HMAC-signed.
 * - The CSRF token is an HMAC of the session id (a signed double-submit
 *   token): it is readable by our own scripts, sent back in a header, and
 *   cannot be forged for another session.
 */
import { SESSION_MAX_AGE } from "./sessionNames";

export { CSRF_COOKIE, CSRF_HEADER, SESSION_COOKIE, SESSION_MAX_AGE } from "./sessionNames";

const encoder = new TextEncoder();

function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (value && value.length >= 16) return value;
  if (process.env.NODE_ENV === "production" && process.env.VERCEL_ENV === "production") {
    // The demo holds no real accounts, so a missing secret degrades to a
    // fixed key rather than taking the site down. Set SESSION_SECRET anyway.
    console.warn("SESSION_SECRET is not set; using the demo fallback key.");
  }
  return "mizan-demo-only-secret-change-me";
}

function toBase64Url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = "";
  for (const b of arr) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toBase64Url(await crypto.subtle.sign("HMAC", key, encoder.encode(message)));
}

/** Constant-time comparison, to avoid leaking how much of a token matched. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export interface Session {
  id: string;
  expires: number;
}

export async function createSession(now = Date.now()) {
  const id = toBase64Url(crypto.getRandomValues(new Uint8Array(18)));
  const expires = now + SESSION_MAX_AGE * 1000;
  const payload = `${id}.${expires}`;
  const token = `${payload}.${await hmac(`session:${payload}`)}`;
  const csrf = await hmac(`csrf:${id}`);
  return { token, csrf };
}

export async function verifySession(token: string | undefined, now = Date.now()): Promise<Session | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [id, expiresRaw, signature] = parts;
  const expires = Number(expiresRaw);
  if (!id || !Number.isFinite(expires) || expires < now) return null;
  const expected = await hmac(`session:${id}.${expiresRaw}`);
  return safeEqual(signature, expected) ? { id, expires } : null;
}

export async function verifyCsrf(session: Session, token: string | null | undefined): Promise<boolean> {
  if (!token) return false;
  return safeEqual(token, await hmac(`csrf:${session.id}`));
}
