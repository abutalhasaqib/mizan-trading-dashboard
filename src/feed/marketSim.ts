import { gaussian, mulberry32 } from "@/lib/prng";
import { SYMBOLS, openingState, roundToTick, tickSize, type SymbolMeta } from "@/lib/symbols";
import type { Book, BookLevel, Quote, Trade } from "./types";

export function openingQuote(meta: SymbolMeta): Quote {
  const o = openingState(meta);
  const tick = tickSize(o.last);
  return {
    symbol: meta.symbol,
    last: o.last,
    prevClose: meta.prevClose,
    open: o.open,
    high: o.high,
    low: o.low,
    bid: roundToTick(o.last - tick),
    ask: roundToTick(o.last + tick),
    volume: o.volume,
    ts: 0,
  };
}

export function openingQuotes(): Quote[] {
  return SYMBOLS.map(openingQuote);
}

const BOOK_DEPTH = 8;

/**
 * A seeded market simulation. Pure with respect to time: the caller passes
 * `now`, so tests can drive it deterministically.
 */
export class MarketSim {
  private rand: () => number;
  private quotes = new Map<string, Quote>();
  private metas = new Map<string, SymbolMeta>();
  private momentum = new Map<string, number>();
  private tradeSeq = 0;

  constructor(seed = 20261207) {
    this.rand = mulberry32(seed);
    for (const meta of SYMBOLS) {
      this.metas.set(meta.symbol, meta);
      this.quotes.set(meta.symbol, openingQuote(meta));
      this.momentum.set(meta.symbol, 0);
    }
  }

  quote(symbol: string): Quote | undefined {
    return this.quotes.get(symbol);
  }

  /** Advance a handful of symbols by one step and return their new quotes. */
  step(now: number, focus?: Iterable<string>): Quote[] {
    const picked = new Set<string>(focus);
    const count = 3 + Math.floor(this.rand() * 5);
    for (let i = 0; i < count; i++) {
      picked.add(SYMBOLS[Math.floor(this.rand() * SYMBOLS.length)].symbol);
    }
    const out: Quote[] = [];
    for (const symbol of picked) {
      const next = this.advance(symbol, now);
      if (next) out.push(next);
    }
    return out;
  }

  /**
   * Advance each symbol with probability `rate` × its liquidity, so busy
   * names tick often and quiet ones rarely, as on a real exchange.
   */
  stepAtRate(now: number, rate: number): Quote[] {
    const out: Quote[] = [];
    for (const meta of SYMBOLS) {
      if (this.rand() >= rate * meta.liquidity) continue;
      const next = this.advance(meta.symbol, now);
      if (next) out.push(next);
    }
    return out;
  }

  private advance(symbol: string, now: number): Quote | undefined {
    const prev = this.quotes.get(symbol);
    const meta = this.metas.get(symbol);
    if (!prev || !meta) return undefined;
    const tick = tickSize(prev.last);
    // Mean-reverting momentum keeps prices lively without drifting off.
    const m = (this.momentum.get(symbol) ?? 0) * 0.86 + gaussian(this.rand) * 0.55;
    this.momentum.set(symbol, m);
    const pull = ((meta.prevClose - prev.last) / meta.prevClose) * 6;
    const ticks = Math.round(m + pull);
    const floor = meta.prevClose * 0.9;
    const cap = meta.prevClose * 1.1;
    const last = roundToTick(Math.min(cap, Math.max(floor, prev.last + ticks * tick)));
    const spread = tick * (1 + Math.floor(this.rand() * 2));
    const bid = roundToTick(last - (this.rand() < 0.5 ? 0 : tick));
    const next: Quote = {
      ...prev,
      last,
      bid,
      ask: roundToTick(bid + spread),
      high: Math.max(prev.high, last),
      low: Math.min(prev.low, last),
      volume: prev.volume + Math.round((200 + this.rand() * 9000) * meta.liquidity),
      ts: now,
    };
    this.quotes.set(symbol, next);
    return next;
  }

  book(symbol: string, now: number): Book | undefined {
    const q = this.quotes.get(symbol);
    const meta = this.metas.get(symbol);
    if (!q || !meta) return undefined;
    const tick = tickSize(q.last);
    const level = (price: number, depth: number): BookLevel => ({
      price: roundToTick(price),
      size: Math.round((1500 + this.rand() * 42_000) * meta.liquidity * (1 + depth * 0.18) / 100) * 100,
    });
    const bids: BookLevel[] = [];
    const asks: BookLevel[] = [];
    for (let i = 0; i < BOOK_DEPTH; i++) {
      bids.push(level(q.bid - i * tick, i));
      asks.push(level(q.ask + i * tick, i));
    }
    return { symbol, bids, asks, ts: now };
  }

  trade(symbol: string, now: number): Trade | undefined {
    const q = this.quotes.get(symbol);
    const meta = this.metas.get(symbol);
    if (!q || !meta) return undefined;
    const side = this.rand() < 0.5 ? "buy" : "sell";
    return {
      id: `t${++this.tradeSeq}`,
      symbol,
      side,
      price: side === "buy" ? q.ask : q.bid,
      size: Math.max(1, Math.round((50 + this.rand() * 6000) * meta.liquidity)),
      ts: now,
    };
  }
}
