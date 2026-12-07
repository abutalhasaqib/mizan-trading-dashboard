import { generateCandles, tradingDaysBefore } from "./candles";
import { direction, formatPercent, formatPrice, formatSigned } from "./format";
import { getSymbol, roundToTick } from "./symbols";

test("prices use three decimals below 10 riyals and two above", () => {
  expect(formatPrice(2.334)).toBe("2.334");
  expect(formatPrice(17.4)).toBe("17.40");
  expect(formatPrice(9.99, 10.2)).toBe("9.99");
});

test("changes always carry a sign", () => {
  expect(formatSigned(1.5)).toBe("+1.50");
  expect(formatSigned(-1.5)).toBe("−1.50");
  expect(formatSigned(0)).toBe("0.00");
  expect(formatPercent(0.0123)).toBe("+1.23%");
  expect(direction(-0.1)).toBe("down");
});

test("rounds to the tick size", () => {
  expect(roundToTick(2.3344)).toBeCloseTo(2.334);
  expect(roundToTick(17.416)).toBeCloseTo(17.42);
});

test("trading days skip the Qatari weekend", () => {
  const days = tradingDaysBefore(new Date("2026-12-07T10:00:00Z"), 10);
  expect(days).toHaveLength(10);
  expect(days.at(-1)).toBe("2026-12-06");
  for (const day of days) expect([5, 6]).not.toContain(new Date(`${day}T00:00:00Z`).getUTCDay());
});

test("candle history ends at the previous close and is internally consistent", () => {
  const meta = getSymbol("QNBK")!;
  const candles = generateCandles(meta, tradingDaysBefore(new Date("2026-12-07T10:00:00Z"), 60));
  expect(candles.at(-1)?.close).toBe(meta.prevClose);
  for (const c of candles) {
    expect(c.high).toBeGreaterThanOrEqual(Math.max(c.open, c.close));
    expect(c.low).toBeLessThanOrEqual(Math.min(c.open, c.close));
  }
});
