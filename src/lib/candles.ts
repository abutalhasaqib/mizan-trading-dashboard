import { gaussian, hashString, mulberry32 } from "./prng";
import { roundToTick, type SymbolMeta } from "./symbols";

export interface Candle {
  /** ISO date, YYYY-MM-DD. */
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Trading days ending the day before `today`. The Qatari weekend is Friday and Saturday. */
export function tradingDaysBefore(today: Date, count: number): string[] {
  const days: string[] = [];
  const cursor = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  while (days.length < count) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    const dow = cursor.getUTCDay();
    if (dow !== 5 && dow !== 6) days.push(isoDate(cursor));
  }
  return days.reverse();
}

/**
 * Deterministic daily candles for a symbol. The series is generated as a
 * random walk and then scaled so the final close equals the previous close,
 * which keeps the chart continuous with the live feed.
 */
export function generateCandles(meta: SymbolMeta, days: string[]): Candle[] {
  const rand = mulberry32(hashString(`candles:${meta.symbol}`));
  const drift = (rand() - 0.45) * 0.0012;
  const vol = 0.009 + rand() * 0.009;
  const raw: Omit<Candle, "time">[] = [];
  let price = 100;
  for (let i = 0; i < days.length; i++) {
    const open = price * (1 + gaussian(rand) * vol * 0.25);
    const close = open * (1 + drift + gaussian(rand) * vol);
    const high = Math.max(open, close) * (1 + Math.abs(gaussian(rand)) * vol * 0.45);
    const low = Math.min(open, close) * (1 - Math.abs(gaussian(rand)) * vol * 0.45);
    const volume = Math.round((500_000 + rand() * 4_000_000) * meta.liquidity);
    raw.push({ open, high, low, close, volume });
    price = close;
  }
  const scale = meta.prevClose / price;
  return raw.map((c, i) => {
    const open = roundToTick(c.open * scale);
    const close = i === raw.length - 1 ? meta.prevClose : roundToTick(c.close * scale);
    return {
      time: days[i],
      open,
      close,
      high: Math.max(roundToTick(c.high * scale), open, close),
      low: Math.min(roundToTick(c.low * scale), open, close),
      volume: c.volume,
    };
  });
}

/** A smooth value series ending at `endValue`, used for portfolio performance. */
export function generateSeries(seedKey: string, days: string[], endValue: number) {
  const rand = mulberry32(hashString(seedKey));
  const values: number[] = [];
  let v = 100;
  for (let i = 0; i < days.length; i++) {
    v *= 1 + 0.0007 + gaussian(rand) * 0.006;
    values.push(v);
  }
  const scale = endValue / v;
  return days.map((time, i) => ({ time, value: Math.round(values[i] * scale * 100) / 100 }));
}
