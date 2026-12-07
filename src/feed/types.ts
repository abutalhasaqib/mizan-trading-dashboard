export interface Quote {
  symbol: string;
  last: number;
  prevClose: number;
  open: number;
  high: number;
  low: number;
  bid: number;
  ask: number;
  volume: number;
  /** Epoch ms of the last update; 0 for the opening snapshot. */
  ts: number;
}

export interface BookLevel {
  price: number;
  size: number;
}

export interface Book {
  symbol: string;
  bids: BookLevel[];
  asks: BookLevel[];
  ts: number;
}

export interface Trade {
  id: string;
  symbol: string;
  price: number;
  size: number;
  side: "buy" | "sell";
  ts: number;
}

/** `quotes` carries every symbol; `book:SYM` and `trades:SYM` are per symbol. */
export type Channel = "quotes" | `book:${string}` | `trades:${string}`;

export type ServerMessage =
  | { type: "quote"; data: Quote }
  | { type: "book"; data: Book }
  | { type: "trade"; data: Trade }
  | { type: "pong"; ts: number };

export type ClientMessage =
  | { type: "subscribe"; channel: Channel }
  | { type: "unsubscribe"; channel: Channel }
  | { type: "ping"; ts: number };

export type FeedStatus = "idle" | "connecting" | "open" | "reconnecting" | "closed";

export interface TransportHandlers {
  onOpen(): void;
  onMessage(message: ServerMessage): void;
  onClose(): void;
}

/**
 * The seam between the feed and the wire. The demo uses an in-browser
 * simulation; a production build swaps in the WebSocket transport without
 * touching anything above this interface.
 */
export interface Transport {
  connect(handlers: TransportHandlers): void;
  send(message: ClientMessage): void;
  close(): void;
}
