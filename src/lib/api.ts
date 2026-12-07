import type { Candle } from "./candles";
import type { OrderRequest } from "./orderRules";
import type { Range } from "./ranges";
import { CSRF_COOKIE, CSRF_HEADER } from "./sessionNames";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(`${status} ${code}`);
  }
}

function readCookie(name: string): string {
  const match = document.cookie.split("; ").find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : "";
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const mutating = init?.method && init.method !== "GET";
  const response = await fetch(url, {
    ...init,
    credentials: "same-origin",
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(mutating ? { [CSRF_HEADER]: readCookie(CSRF_COOKIE) } : {}),
      ...init?.headers,
    },
  });
  if (!response.ok) {
    let code = "requestFailed";
    try {
      code = ((await response.json()) as { error?: string }).error ?? code;
    } catch {}
    // An expired session sends the user back to sign in rather than failing silently.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full reload is wanted when the session changes
    if (response.status === 401 && typeof window !== "undefined") window.location.assign("/login");
    throw new ApiError(response.status, code);
  }
  return (await response.json()) as T;
}

export interface HistoryResponse {
  symbol: string;
  range: Range;
  today: string;
  candles: Candle[];
}

export interface PerformanceResponse {
  range: Range;
  today: string;
  points: { time: string; value: number }[];
}

export const api = {
  signIn: () => request<{ ok: true }>("/api/session", { method: "POST" }),
  signOut: () => request<{ ok: true }>("/api/session", { method: "DELETE" }),
  history: (symbol: string, range: Range) =>
    request<HistoryResponse>(`/api/history/${encodeURIComponent(symbol)}?range=${range}`),
  performance: (range: Range) => request<PerformanceResponse>(`/api/performance?range=${range}`),
  placeOrder: (order: OrderRequest) =>
    request<{ id: string; acceptedAt: number }>("/api/orders", { method: "POST", body: JSON.stringify(order) }),
};
