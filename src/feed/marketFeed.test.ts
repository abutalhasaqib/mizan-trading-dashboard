import { MarketFeed } from "./marketFeed";
import { openingQuotes } from "./marketSim";
import { QuoteStore } from "./quoteStore";
import type { ClientMessage, Quote, ServerMessage, Transport, TransportHandlers } from "./types";

class FakeTransport implements Transport {
  handlers: TransportHandlers | null = null;
  sent: ClientMessage[] = [];
  connect(handlers: TransportHandlers) {
    this.handlers = handlers;
  }
  send(message: ClientMessage) {
    this.sent.push(message);
  }
  close() {
    const h = this.handlers;
    this.handlers = null;
    h?.onClose();
  }
  open() {
    this.handlers?.onOpen();
  }
  emit(message: ServerMessage) {
    this.handlers?.onMessage(message);
  }
}

function setup() {
  const transports: FakeTransport[] = [];
  const flushes: (() => void)[] = [];
  const store = new QuoteStore(openingQuotes());
  const feed = new MarketFeed(
    () => {
      const t = new FakeTransport();
      transports.push(t);
      return t;
    },
    store,
    { schedule: (flush) => flushes.push(flush), backoffBaseMs: 100, backoffMaxMs: 400, heartbeatMs: 1000 },
  );
  return { feed, store, transports, flushes };
}

const tick = (store: QuoteStore, symbol: string, last: number, ts: number): Quote => ({
  ...store.getQuote(symbol)!,
  last,
  ts,
});

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test("coalesces a burst of messages into one store update, keeping the latest per symbol", () => {
  const { feed, store, transports, flushes } = setup();
  const batches: Quote[][] = [];
  store.subscribeBatch((b) => batches.push(b));
  feed.connect();
  transports[0].open();

  for (let i = 1; i <= 500; i++) {
    transports[0].emit({ type: "quote", data: tick(store, "QNBK", 17 + i / 1000, i) });
    transports[0].emit({ type: "quote", data: tick(store, "IQCD", 12 + i / 1000, i) });
  }

  // 1,000 messages arrived, but only one flush was requested and nothing has painted yet.
  expect(flushes).toHaveLength(1);
  expect(batches).toHaveLength(0);

  flushes[0]();
  expect(batches).toHaveLength(1);
  expect(batches[0]).toHaveLength(2);
  expect(store.getQuote("QNBK")?.last).toBeCloseTo(17.5);
  expect(feed.stats).toEqual({ messages: 1000, flushes: 1 });
});

test("notifies only subscribers of the symbols that changed", () => {
  const { feed, store, transports, flushes } = setup();
  const qnbk = jest.fn();
  const ords = jest.fn();
  store.subscribeQuote("QNBK", qnbk);
  store.subscribeQuote("ORDS", ords);
  feed.connect();
  transports[0].open();
  transports[0].emit({ type: "quote", data: tick(store, "QNBK", 17.5, 1) });
  flushes[0]();
  expect(qnbk).toHaveBeenCalledTimes(1);
  expect(ords).not.toHaveBeenCalled();
});

test("reconnects with exponential backoff and replays subscriptions", () => {
  const { feed, transports } = setup();
  const statuses: string[] = [];
  feed.onStatus((s) => statuses.push(s));
  feed.connect();
  feed.subscribe("quotes");
  feed.subscribe("book:QNBK");
  transports[0].open();
  expect(transports[0].sent).toEqual([
    { type: "subscribe", channel: "quotes" },
    { type: "subscribe", channel: "book:QNBK" },
  ]);

  // First drop: retry after the base delay.
  transports[0].close();
  expect(feed.status).toBe("reconnecting");
  jest.advanceTimersByTime(99);
  expect(transports).toHaveLength(1);
  jest.advanceTimersByTime(1);
  expect(transports).toHaveLength(2);

  // The retry fails before opening: the delay doubles.
  transports[1].close();
  jest.advanceTimersByTime(199);
  expect(transports).toHaveLength(2);
  jest.advanceTimersByTime(1);
  expect(transports).toHaveLength(3);

  transports[2].open();
  expect(feed.status).toBe("open");
  expect(transports[2].sent).toEqual([
    { type: "subscribe", channel: "quotes" },
    { type: "subscribe", channel: "book:QNBK" },
  ]);
  expect(statuses).toEqual(["connecting", "open", "reconnecting", "open"]);
});

test("caps the backoff delay", () => {
  const { feed, transports } = setup();
  feed.connect();
  for (let i = 0; i < 6; i++) {
    transports.at(-1)!.close();
    jest.advanceTimersByTime(400);
  }
  expect(feed.nextBackoffMs()).toBe(400);
});

test("shares a channel between subscribers and unsubscribes after the last one leaves", () => {
  const { feed, transports } = setup();
  feed.connect();
  transports[0].open();
  const a = feed.subscribe("book:QNBK");
  const b = feed.subscribe("book:QNBK");
  expect(transports[0].sent.filter((m) => m.type === "subscribe")).toHaveLength(1);
  a();
  a(); // releasing twice must not double-count
  expect(transports[0].sent.some((m) => m.type === "unsubscribe")).toBe(false);
  b();
  expect(transports[0].sent.at(-1)).toEqual({ type: "unsubscribe", channel: "book:QNBK" });
});

test("treats missed heartbeats as a dead connection", () => {
  const { feed, transports } = setup();
  feed.connect();
  transports[0].open();
  jest.advanceTimersByTime(1000);
  expect(transports[0].sent.at(-1)?.type).toBe("ping");
  // No pong ever arrives.
  jest.advanceTimersByTime(3000);
  expect(feed.status).toBe("reconnecting");
});

test("does not reconnect after a deliberate close", () => {
  const { feed, transports } = setup();
  feed.connect();
  transports[0].open();
  feed.close();
  jest.advanceTimersByTime(10_000);
  expect(transports).toHaveLength(1);
  expect(feed.status).toBe("closed");
});
