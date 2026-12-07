import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { CSRF_HEADER, SESSION_COOKIE, verifyCsrf, verifySession, type Session } from "./session";

export function jsonError(status: number, code: string) {
  return NextResponse.json({ error: code }, { status });
}

/** Returns the session, or a 401 response to send back. */
export async function requireSession(): Promise<Session | NextResponse> {
  const jar = await cookies();
  const session = await verifySession(jar.get(SESSION_COOKIE)?.value);
  return session ?? jsonError(401, "unauthenticated");
}

/** For state-changing requests: session plus a matching CSRF token and same-origin check. */
export async function requireMutation(request: Request): Promise<Session | NextResponse> {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) {
    return jsonError(403, "crossOrigin");
  }
  if (!(await verifyCsrf(session, request.headers.get(CSRF_HEADER)))) {
    return jsonError(403, "csrf");
  }
  return session;
}
