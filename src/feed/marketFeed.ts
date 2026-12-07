import type { QuoteStore } from "./quoteStore";
import type { Book, Channel, FeedStatus, Quote, ServerMessage, Trade, Transport } from "./types";

export interface FeedOptions {
  /** Schedules a flush. Defaults to requestAnimationFrame. */
  schedule?: (flush: () => void) => void;
  heartbeatMs?: number;
  /** Base and ceiling for exponential reconnect backoff. */
  backoffBaseMs?: number;
  backoffMaxMs?: number;
}

const defaultSchedule = (flush: () => void) => {
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => flush());
  else setTimeout(flush, 16);
};

/**
 * Client for the market data stream.
 *
 * The important part is coalescing. A busy feed can deliver hundreds of
 * messages a second; painting each one would freeze the page. Messages are
 * buffered, the latest value per symbol wins, and the buffer is flushed to
 * the store at most once per animation frame.
 */
export class MarketFeed {
  status: FeedStatus = "idle";
  /** Messages received and flushes performed, exposed for the status panel. */
  stats = { messages: 0, flushes: 0 };

  private transport: Transport | null = null;
  private refCounts = new Map<Channel, number>();
  private statusListeners = new Set<(status: FeedStatus) => void>();
  private pendingQuotes = new Map<string, Quote>();
  private pendingBooks = new Map<string, Book>();
  private pendingTrades: Trade[] = [];
  private flushScheduled = false;
  private attempts = 0;
  private wantOpen = false;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private lastPong = 0;

  constructor(
    private createTransport: () => Transport,
    private store: QuoteStore,
    private options: FeedOptions = {},
  ) {}

  connect() {
    if (this.wantOpen) return;
    this.wantOpen = true;
    this.open("connecting");
  }

  close() {
    this.wantOpen = false;
    this.clearTimers();
    const transport = this.transport;
    this.transport = null;
    transport?.close();
    this.setStatus("closed");
  }

  /** Drops the connection as a network failure would; the feed then reconnects. */
  simulateDrop() {
    const transport = this.transport;
    if (!transport) return;
    transport.close();
  }

  /** Reference-counted, so two components can share a channel safely. */
  subscribe(channel: Channel): () => void {
    const count = this.refCounts.get(channel) ?? 0;
    this.refCounts.set(channel, count + 1);
    if (count === 0 && this.status === "open") this.transport?.send({ type: "subscribe", channel });
    let active = true;
    return () => {
      if (!active) return;
      active = false;
      const current = this.refCounts.get(channel) ?? 0;
      if (current <= 1) {
        this.refCounts.delete(channel);
        if (this.status === "open") this.transport?.send({ type: "unsubscribe", channel });
      } else {
        this.refCounts.set(channel, current - 1);
      }
    };
  }

  onStatus(listener: (status: FeedStatus) => void): () => void {
    this.statusListeners.add(listener);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  nextBackoffMs(): number {
    const base = this.options.backoffBaseMs ?? 500;
    const max = this.options.backoffMaxMs ?? 8000;
    return Math.min(max, base * 2 ** Math.max(0, this.attempts - 1));
  }

  private open(status: FeedStatus) {
    this.setStatus(status);
    const transport = this.createTransport();
    this.transport = transport;
    transport.connect({
      onOpen: () => {
        if (this.transport !== transport) return;
        this.attempts = 0;
        this.lastPong = Date.now();
        this.setStatus("open");
        // Subscriptions do not survive a reconnect, so replay them.
        for (const channel of this.refCounts.keys()) transport.send({ type: "subscribe", channel });
        this.startHeartbeat(transport);
      },
      onMessage: (message) => {
        if (this.transport === transport) this.receive(message);
      },
      onClose: () => {
        if (this.transport !== transport) return;
        this.transport = null;
        this.clearTimers();
        if (!this.wantOpen) return;
        this.attempts += 1;
        this.setStatus("reconnecting");
        this.reconnectTimer = setTimeout(() => this.open("reconnecting"), this.nextBackoffMs());
      },
    });
  }

  private startHeartbeat(transport: Transport) {
    const interval = this.options.heartbeatMs ?? 5000;
    this.heartbeatTimer = setInterval(() => {
      // Two missed pongs means the link is dead even if no close event fired.
      if (Date.now() - this.lastPong > interval * 2.5) transport.close();
      else transport.send({ type: "ping", ts: Date.now() });
    }, interval);
  }

  private receive(message: ServerMessage) {
    this.stats.messages += 1;
    switch (message.type) {
      case "quote":
        this.pendingQuotes.set(message.data.symbol, message.data);
        break;
      case "book":
        this.pendingBooks.set(message.data.symbol, message.data);
        break;
      case "trade":
        this.pendingTrades.push(message.data);
        break;
      case "pong":
        this.lastPong = Date.now();
        return;
    }
    if (!this.flushScheduled) {
      this.flushScheduled = true;
      (this.options.schedule ?? defaultSchedule)(() => this.flush());
    }
  }

  private flush() {
    this.flushScheduled = false;
    this.stats.flushes += 1;
    if (this.pendingQuotes.size > 0) {
      const batch = Array.from(this.pendingQuotes.values());
      this.pendingQuotes.clear();
      this.store.applyQuotes(batch);
    }
    if (this.pendingBooks.size > 0) {
      for (const book of this.pendingBooks.values()) this.store.applyBook(book);
      this.pendingBooks.clear();
    }
    if (this.pendingTrades.length > 0) {
      const trades = this.pendingTrades;
      this.pendingTrades = [];
      this.store.applyTrades(trades);
    }
  }

  private clearTimers() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.reconnectTimer = this.heartbeatTimer = null;
  }

  private setStatus(status: FeedStatus) {
    if (this.status === status) return;
    this.status = status;
    this.statusListeners.forEach((l) => l(status));
  }
}
