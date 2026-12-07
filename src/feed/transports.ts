import { MarketSim } from "./marketSim";
import type { Channel, ClientMessage, ServerMessage, Transport, TransportHandlers } from "./types";

export type SimSpeed = "realistic" | "busy" | "stress";
export const SIM_SPEEDS: SimSpeed[] = ["realistic", "busy", "stress"];

/**
 * How lively the simulated market is, per 100 ms step.
 * - realistic: a liquid stock ticks every few seconds, like a Gulf exchange.
 * - busy: about two ticks a second per stock, like a large US name.
 * - stress: thousands of messages a second, to exercise the batching.
 */
const PROFILES: Record<SimSpeed, { rounds: number; rate: number; book: number; trade: number }> = {
  realistic: { rounds: 1, rate: 0.035, book: 0.3, trade: 0.12 },
  busy: { rounds: 1, rate: 0.22, book: 1, trade: 0.45 },
  stress: { rounds: 20, rate: 1, book: 1, trade: 0.9 },
};

/** Shared, mutable setting, so the speed can change without reconnecting. */
export interface SimControl {
  speed: SimSpeed;
}

interface SimOptions {
  seed?: number;
  control?: SimControl;
  /** Milliseconds between simulation steps. */
  intervalMs?: number;
  /** Simulated handshake latency. */
  connectDelayMs?: number;
}

/**
 * Behaves like a socket to a market data server, but generates the stream
 * in the browser. Used because the demo is hosted without a socket server.
 */
export class SimTransport implements Transport {
  private handlers: TransportHandlers | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private openTimer: ReturnType<typeof setTimeout> | null = null;
  private channels = new Set<Channel>();
  /** Channels that have not had their first message yet. */
  private fresh = new Set<Channel>();
  private sim: MarketSim;

  constructor(private options: SimOptions = {}, sim?: MarketSim) {
    this.sim = sim ?? new MarketSim(options.seed);
  }

  connect(handlers: TransportHandlers) {
    this.handlers = handlers;
    this.openTimer = setTimeout(() => {
      handlers.onOpen();
      this.timer = setInterval(() => this.tick(), this.options.intervalMs ?? 100);
    }, this.options.connectDelayMs ?? 350);
  }

  send(message: ClientMessage) {
    if (message.type === "subscribe") {
      this.channels.add(message.channel);
      this.fresh.add(message.channel);
    } else if (message.type === "unsubscribe") this.channels.delete(message.channel);
    else if (message.type === "ping") this.emit({ type: "pong", ts: message.ts });
  }

  close() {
    if (this.openTimer) clearTimeout(this.openTimer);
    if (this.timer) clearInterval(this.timer);
    this.openTimer = this.timer = null;
    const handlers = this.handlers;
    this.handlers = null;
    handlers?.onClose();
  }

  private emit(message: ServerMessage) {
    this.handlers?.onMessage(message);
  }

  private tick() {
    const now = Date.now();
    const profile = PROFILES[this.options.control?.speed ?? "realistic"];
    if (this.channels.has("quotes")) {
      for (let round = 0; round < profile.rounds; round++) {
        for (const quote of this.sim.stepAtRate(now, profile.rate)) this.emit({ type: "quote", data: quote });
      }
    }
    for (const channel of this.channels) {
      // A new subscriber gets a snapshot straight away rather than waiting for a change.
      const first = this.fresh.delete(channel);
      if (channel.startsWith("book:") && (first || Math.random() < profile.book)) {
        const book = this.sim.book(channel.slice(5), now);
        if (book) this.emit({ type: "book", data: book });
      } else if (channel.startsWith("trades:") && Math.random() < profile.trade) {
        const trade = this.sim.trade(channel.slice(7), now);
        if (trade) this.emit({ type: "trade", data: trade });
      }
    }
  }
}

/**
 * The production transport: JSON frames over a real WebSocket. Not used by
 * the hosted demo, but it satisfies the same interface and is unit-tested.
 */
export class WebSocketTransport implements Transport {
  private socket: WebSocket | null = null;

  constructor(
    private url: string,
    private createSocket: (url: string) => WebSocket = (u) => new WebSocket(u),
  ) {}

  connect(handlers: TransportHandlers) {
    const socket = this.createSocket(this.url);
    this.socket = socket;
    socket.onopen = () => handlers.onOpen();
    socket.onclose = () => handlers.onClose();
    socket.onerror = () => socket.close();
    socket.onmessage = (event) => {
      try {
        const parsed: unknown = JSON.parse(String(event.data));
        if (isServerMessage(parsed)) handlers.onMessage(parsed);
      } catch {
        // A malformed frame is dropped; the feed must never crash the UI.
      }
    };
  }

  send(message: ClientMessage) {
    if (this.socket?.readyState === 1) this.socket.send(JSON.stringify(message));
  }

  close() {
    this.socket?.close();
    this.socket = null;
  }
}

function isServerMessage(value: unknown): value is ServerMessage {
  if (typeof value !== "object" || value === null) return false;
  const type = (value as { type?: unknown }).type;
  return type === "quote" || type === "book" || type === "trade" || type === "pong";
}
