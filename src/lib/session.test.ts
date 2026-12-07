/** @jest-environment node */
import { createSession, safeEqual, verifyCsrf, verifySession } from "./session";

test("a fresh session verifies and its CSRF token matches", async () => {
  const { token, csrf } = await createSession();
  const session = await verifySession(token);
  expect(session).not.toBeNull();
  expect(await verifyCsrf(session!, csrf)).toBe(true);
});

test("a tampered or expired session is rejected", async () => {
  const now = Date.now();
  const { token } = await createSession(now);
  const [id, expires, signature] = token.split(".");
  expect(await verifySession(`${id}.${Number(expires) + 1000}.${signature}`)).toBeNull();
  expect(await verifySession(`other.${expires}.${signature}`)).toBeNull();
  expect(await verifySession(token, now + 9 * 60 * 60 * 1000)).toBeNull();
  expect(await verifySession("garbage")).toBeNull();
  expect(await verifySession(undefined)).toBeNull();
});

test("a CSRF token from one session does not work for another", async () => {
  const a = await createSession();
  const b = await createSession();
  const sessionB = await verifySession(b.token);
  expect(await verifyCsrf(sessionB!, a.csrf)).toBe(false);
  expect(await verifyCsrf(sessionB!, null)).toBe(false);
});

test("safeEqual compares strings", () => {
  expect(safeEqual("abc", "abc")).toBe(true);
  expect(safeEqual("abc", "abd")).toBe(false);
  expect(safeEqual("abc", "abcd")).toBe(false);
});
