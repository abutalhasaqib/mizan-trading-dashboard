/** Cookie and header names, kept apart so browser code does not pull in the signing code. */
export const SESSION_COOKIE = "mz_session";
export const CSRF_COOKIE = "mz_csrf";
export const CSRF_HEADER = "x-csrf-token";
export const SESSION_MAX_AGE = 60 * 60 * 8;
