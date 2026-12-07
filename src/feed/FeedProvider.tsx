"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { MarketFeed } from "./marketFeed";
import { MarketSim, openingQuotes } from "./marketSim";
import { QuoteStore } from "./quoteStore";
import { SimTransport, WebSocketTransport, type SimControl, type SimSpeed } from "./transports";
import type { Book, Channel, FeedStatus, Quote, Trade } from "./types";

interface FeedCore {
  feed: MarketFeed;
  store: QuoteStore;
  applySpeed: (speed: SimSpeed) => void;
  /** False when a real socket URL is configured. */
  simulated: boolean;
}

interface FeedContextValue extends FeedCore {
  speed: SimSpeed;
  setSpeed: (speed: SimSpeed) => void;
}

const FeedContext = createContext<FeedContextValue | null>(null);

function createFeed(): FeedCore {
  const store = new QuoteStore(openingQuotes());
  const wsUrl = process.env.NEXT_PUBLIC_MARKET_WS_URL;
  // One simulation outlives reconnects, so prices carry on where they left off.
  const sim = new MarketSim();
  const control: SimControl = { speed: "realistic" };
  const feed = new MarketFeed(
    () => (wsUrl ? new WebSocketTransport(wsUrl) : new SimTransport({ control }, sim)),
    store,
  );
  return {
    feed,
    store,
    simulated: !wsUrl,
    applySpeed: (speed) => {
      control.speed = speed;
    },
  };
}

export function FeedProvider({ children }: { children: React.ReactNode }) {
  const [core] = useState(createFeed);
  const [speed, setSpeedState] = useState<SimSpeed>("realistic");
  const setSpeed = useCallback(
    (next: SimSpeed) => {
      core.applySpeed(next);
      setSpeedState(next);
    },
    [core],
  );
  const value = useMemo(() => ({ ...core, speed, setSpeed }), [core, speed, setSpeed]);

  useEffect(() => {
    core.feed.connect();
    const release = core.feed.subscribe("quotes");
    return () => {
      release();
      core.feed.close();
    };
  }, [core]);

  return <FeedContext.Provider value={value}>{children}</FeedContext.Provider>;
}

export function useFeed(): FeedContextValue {
  const value = useContext(FeedContext);
  if (!value) throw new Error("useFeed must be used inside <FeedProvider>");
  return value;
}

export function useFeedStatus(): FeedStatus {
  const { feed } = useFeed();
  return useSyncExternalStore(
    (l) => feed.onStatus(l),
    () => feed.status,
    () => "idle" as FeedStatus,
  );
}

/** Live quote for one symbol. Re-renders only when that symbol ticks. */
export function useQuote(symbol: string): Quote | undefined {
  const { store } = useFeed();
  return useSyncExternalStore(
    (l) => store.subscribeQuote(symbol, l),
    () => store.getQuote(symbol),
    () => store.getQuote(symbol),
  );
}

/**
 * Every quote, refreshed on a timer rather than per tick. Summary widgets
 * (movers, portfolio totals) do not need 60 updates a second, and a calm
 * number is easier to read than a flickering one.
 */
export function useAllQuotes(intervalMs = 1000): Quote[] {
  const { store } = useFeed();
  const [quotes, setQuotes] = useState(store.getAll);
  useEffect(() => {
    const id = setInterval(() => setQuotes(store.getAll()), intervalMs);
    return () => clearInterval(id);
  }, [store, intervalMs]);
  return quotes;
}

export function useQuoteMap(intervalMs = 1000): Map<string, Quote> {
  const quotes = useAllQuotes(intervalMs);
  return useMemo(() => new Map(quotes.map((q) => [q.symbol, q])), [quotes]);
}

function useChannel(channel: Channel) {
  const { feed } = useFeed();
  useEffect(() => feed.subscribe(channel), [feed, channel]);
}

export function useBook(symbol: string): Book | undefined {
  const { store } = useFeed();
  useChannel(`book:${symbol}`);
  return useSyncExternalStore(
    (l) => store.subscribeBook(symbol, l),
    () => store.getBook(symbol),
    () => undefined,
  );
}

export function useTrades(symbol: string): Trade[] {
  const { store } = useFeed();
  useChannel(`trades:${symbol}`);
  return useSyncExternalStore(
    (l) => store.subscribeTrades(symbol, l),
    () => store.getTrades(symbol),
    () => store.getTrades(symbol),
  );
}

export function useSpark(symbol: string, intervalMs = 2500): number[] {
  const { store } = useFeed();
  const [points, setPoints] = useState(() => store.getSpark(symbol));
  useEffect(() => {
    const id = setInterval(() => setPoints(store.getSpark(symbol)), intervalMs);
    return () => clearInterval(id);
  }, [store, symbol, intervalMs]);
  return points;
}
