import { NextResponse } from "next/server";
import { requireSession } from "@/lib/apiAuth";
import { generateSeries, isoDate, tradingDaysBefore } from "@/lib/candles";
import { RANGE_DAYS, parseRange } from "@/lib/ranges";
import { getSymbol } from "@/lib/symbols";
import { SEED_PORTFOLIO } from "@/store/slices";

export async function GET(request: Request) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const range = parseRange(new URL(request.url).searchParams.get("range"));
  const today = new Date();
  const days = tradingDaysBefore(today, RANGE_DAYS["1Y"]);
  const closeValue = Object.entries(SEED_PORTFOLIO.positions).reduce(
    (sum, [symbol, p]) => sum + p.qty * (getSymbol(symbol)?.prevClose ?? 0),
    SEED_PORTFOLIO.cash,
  );
  const points = generateSeries("performance", days, closeValue).slice(-RANGE_DAYS[range]);
  return NextResponse.json({ range, today: isoDate(today), points });
}
