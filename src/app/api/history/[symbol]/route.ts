import { NextResponse } from "next/server";
import { jsonError, requireSession } from "@/lib/apiAuth";
import { generateCandles, isoDate, tradingDaysBefore } from "@/lib/candles";
import { RANGE_DAYS, parseRange } from "@/lib/ranges";
import { getSymbol } from "@/lib/symbols";

export async function GET(request: Request, { params }: { params: Promise<{ symbol: string }> }) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const meta = getSymbol((await params).symbol);
  if (!meta) return jsonError(404, "unknownSymbol");
  const range = parseRange(new URL(request.url).searchParams.get("range"));
  const today = new Date();
  // Always generate the full year, then slice, so every range agrees on the same bars.
  const days = tradingDaysBefore(today, RANGE_DAYS["1Y"]);
  const candles = generateCandles(meta, days).slice(-RANGE_DAYS[range]);
  return NextResponse.json({ symbol: meta.symbol, range, today: isoDate(today), candles });
}
