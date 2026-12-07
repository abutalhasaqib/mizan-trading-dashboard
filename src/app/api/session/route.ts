import { NextResponse } from "next/server";
import { CSRF_COOKIE, SESSION_COOKIE, SESSION_MAX_AGE, createSession } from "@/lib/session";

const secure = process.env.NODE_ENV === "production";

/** Starts a demo session. No credentials are involved: the demo has one guest account. */
export async function POST() {
  const { token, csrf } = await createSession();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  // Readable by our scripts on purpose: it is echoed back in a request header.
  response.cookies.set(CSRF_COOKIE, csrf, {
    httpOnly: false,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE);
  response.cookies.delete(CSRF_COOKIE);
  return response;
}
