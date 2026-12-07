import type { Book, Quote, Trade } from "./types";

type Listener = () => void;

const MAX_TRADES = 30;
const SPARK_POINTS = 32;
const SPARK_INTERVAL_MS = 2500;
const EMPTY_TRADES: Trade[] = [];

/**
 * Holds live market data outside React. Components subscribe to exactly the
 * symbol they show, so a tick for QNBK re-renders QNBK cells and nothing else.
 * Snapshots are replaced, never mutated, which is what useSyncExternalStore needs.
 */
export class QuoteStore {
  private quotes = new Map<string, Quote>();
  private books = new Map<string, Book>();
  private trades = new Map<string, Trade[]>();
  private sparks = new Map<string, number[]>();
  private sparkAt = new Map<string, number>();
  private symbolListeners = new Map<string, Set<Listener>>();
  private bookListeners = new Map<string, Set<Listener>>();
  private tradeListeners = new Map<string, Set<Listener>>();
  private batchListeners = new Set<(changed: Quote[]) => void>();
  private all: Quote[] = [];
  lastUpdate = 0;

  constructor(initial: Quote[] = []) {
    for (const q of initial) {
      this.quotes.set(q.symbol, q);
      this.sparks.set(q.symbol, seedSpark(q));
    }
    this.all = initial.slice();
  }

  getQuote = (symbol: string): Quote | undefined => this.quotes.get(symbol);
  getAll = (): Quote[] => this.all;
  getBook = (symbol: string): Book | undefined => this.books.get(symbol);
  getTrades = (symbol: string): Trade[] => this.trades.get(symbol) ?? EMPTY_TRADES;
  getSpark = (symbol: string): number[] => this.sparks.get(symbol) ?? [];

  subscribeQuote(symbol: string, listener: Listener) {
    return add(this.symbolListeners, symbol, listener);
  }
  subscribeBook(symbol: string, listener: Listener) {
    return add(this.bookListeners, symbol, listener);
  }
  subscribeTrades(symbol: string, listener: Listener) {
    return add(this.tradeListeners, symbol, listener);
  }
  /** Called once per flushed batch with only the quotes that changed. */
  subscribeBatch(listener: (changed: Quote[]) => void) {
    this.batchListeners.add(listener);
    return () => {
      this.batchListeners.delete(listener);
    };
  }

  applyQuotes(batch: Quote[]) {
    if (batch.length === 0) return;
    for (const q of batch) {
      this.quotes.set(q.symbol, q);
      this.lastUpdate = Math.max(this.lastUpdate, q.ts);
      const at = this.sparkAt.get(q.symbol) ?? 0;
      if (q.ts - at >= SPARK_INTERVAL_MS) {
        this.sparkAt.set(q.symbol, q.ts);
        const next = (this.sparks.get(q.symbol) ?? []).slice(-(SPARK_POINTS - 1));
        next.push(q.last);
        this.sparks.set(q.symbol, next);
      }
    }
    this.all = Array.from(this.quotes.values());
    for (const q of batch) this.symbolListeners.get(q.symbol)?.forEach((l) => l());
    this.batchListeners.forEach((l) => l(batch));
  }

  applyBook(book: Book) {
    this.books.set(book.symbol, book);
    this.bookListeners.get(book.symbol)?.forEach((l) => l());
  }

  applyTrades(batch: Trade[]) {
    const touched = new Set<string>();
    for (const t of batch) {
      const next = [t, ...(this.trades.get(t.symbol) ?? EMPTY_TRADES)].slice(0, MAX_TRADES);
      this.trades.set(t.symbol, next);
      touched.add(t.symbol);
    }
    for (const symbol of touched) this.tradeListeners.get(symbol)?.forEach((l) => l());
  }
}

function add(map: Map<string, Set<Listener>>, key: string, listener: Listener) {
  let set = map.get(key);
  if (!set) map.set(key, (set = new Set()));
  set.add(listener);
  return () => {
    set.delete(listener);
    if (set.size === 0) map.delete(key);
  };
}

/** A plausible intraday path from the open to the current price. */
function seedSpark(q: Quote): number[] {
  const points: number[] = [];
  let seed = 0;
  for (let i = 0; i < q.symbol.length; i++) seed = (seed * 31 + q.symbol.charCodeAt(i)) >>> 0;
  for (let i = 0; i < SPARK_POINTS; i++) {
    const t = i / (SPARK_POINTS - 1);
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const noise = (seed / 4294967296 - 0.5) * (q.high - q.low) * 0.7 * (1 - t);
    points.push(q.open + (q.last - q.open) * t + noise);
  }
  points[SPARK_POINTS - 1] = q.last;
  return points;
}
