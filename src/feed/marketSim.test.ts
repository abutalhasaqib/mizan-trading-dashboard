import { SYMBOLS, tickSize } from "@/lib/symbols";
import { MarketSim } from "./marketSim";
import { WebSocketTransport } from "./transports";

test("is deterministic for a given seed", () => {
  const a = new MarketSim(42);
  const b = new MarketSim(42);
  for (let i = 0; i < 200; i++) expect(a.step(i)).toEqual(b.step(i));
});

test("keeps prices on the tick grid and within 10% of the previous close", () => {
  const sim = new MarketSim(7);
  for (let i = 0; i < 3000; i++) sim.step(i);
  for (const meta of SYMBOLS) {
    const q = sim.quote(meta.symbol)!;
    const steps = q.last / tickSize(q.last);
    expect(Math.abs(steps - Math.round(steps))).toBeLessThan(1e-6);
    expect(q.last).toBeGreaterThanOrEqual(meta.prevClose * 0.9 - 0.011);
    expect(q.last).toBeLessThanOrEqual(meta.prevClose * 1.1 + 0.011);
    expect(q.ask).toBeGreaterThan(q.bid);
    expect(q.high).toBeGreaterThanOrEqual(q.low);
  }
});

test("builds a book with bids below asks, best prices first", () => {
  const sim = new MarketSim(1);
  const book = sim.book("QNBK", 0)!;
  expect(book.bids).toHaveLength(8);
  expect(book.asks[0].price).toBeGreaterThan(book.bids[0].price);
  expect(book.bids[0].price).toBeGreaterThan(book.bids[7].price);
  expect(book.asks[7].price).toBeGreaterThan(book.asks[0].price);
});

test("the WebSocket transport parses frames and ignores malformed ones", () => {
  const socket = { readyState: 1, send: jest.fn(), close: jest.fn() } as unknown as WebSocket;
  const transport = new WebSocketTransport("wss://example.test", () => socket);
  const onMessage = jest.fn();
  transport.connect({ onOpen: jest.fn(), onClose: jest.fn(), onMessage });
  socket.onmessage?.({ data: '{"type":"pong","ts":1}' } as MessageEvent);
  socket.onmessage?.({ data: "not json" } as MessageEvent);
  socket.onmessage?.({ data: '{"type":"somethingElse"}' } as MessageEvent);
  expect(onMessage).toHaveBeenCalledTimes(1);
  transport.send({ type: "subscribe", channel: "quotes" });
  expect(socket.send).toHaveBeenCalledWith('{"type":"subscribe","channel":"quotes"}');
});

test("stepAtRate moves liquid symbols more often than quiet ones", () => {
  const sim = new MarketSim(3);
  const counts = new Map<string, number>();
  for (let i = 0; i < 4000; i++) {
    for (const q of sim.stepAtRate(i, 0.1)) counts.set(q.symbol, (counts.get(q.symbol) ?? 0) + 1);
  }
  // QNBK has liquidity 1.0 and QEWS 0.4, so roughly 400 against 160 updates.
  expect(counts.get("QNBK")!).toBeGreaterThan(counts.get("QEWS")! * 1.8);
  expect(new MarketSim(3).stepAtRate(0, 0)).toEqual([]);
  expect(new MarketSim(3).stepAtRate(0, 5)).toHaveLength(SYMBOLS.length);
});
