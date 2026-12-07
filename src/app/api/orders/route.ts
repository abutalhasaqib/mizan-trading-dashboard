import { NextResponse } from "next/server";
import { jsonError, requireMutation } from "@/lib/apiAuth";
import { orderRequestSchema } from "@/lib/orderRules";

/**
 * Accepts an order. The demo has no matching engine or database: the server
 * authenticates, checks the CSRF token, validates the payload and issues an
 * id; the browser then simulates the fill against the live feed.
 */
export async function POST(request: Request) {
  const session = await requireMutation(request);
  if (session instanceof NextResponse) return session;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "invalidJson");
  }
  const parsed = orderRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalidOrder", issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), code: i.message })) },
      { status: 422 },
    );
  }
  return NextResponse.json({ id: `ORD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, acceptedAt: Date.now(), order: parsed.data });
}
