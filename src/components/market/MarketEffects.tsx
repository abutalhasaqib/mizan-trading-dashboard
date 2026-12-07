"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { useStore } from "react-redux";
import { useFeed } from "@/feed/FeedProvider";
import { formatInt, formatPrice } from "@/lib/format";
import { limitCrossed } from "@/lib/orderRules";
import type { AppStore } from "@/store";
import { alertTriggered } from "@/store/slices";
import { toast } from "@/ui/Toast";
import { fillOrder } from "./useOrders";

/**
 * Watches the feed for two things: resting limit orders the market has
 * traded through, and price alerts that have been crossed. Renders nothing.
 */
export function MarketEffects() {
  const { store: quotes } = useFeed();
  const store = useStore() as AppStore;
  const t = useTranslations("orders");
  const ta = useTranslations("alerts");

  useEffect(
    () =>
      quotes.subscribeBatch((changed) => {
        const state = store.getState();
        for (const quote of changed) {
          for (const order of state.orders) {
            if (order.status !== "open" || order.symbol !== quote.symbol || order.limitPrice === undefined) continue;
            if (!limitCrossed(order.side, order.limitPrice, quote.bid, quote.ask)) continue;
            fillOrder(store.dispatch, order, order.limitPrice, quote.ts);
            toast({
              tone: "success",
              title: t("filledTitle"),
              description: t("filledBody", {
                side: t(order.side),
                qty: formatInt(order.qty),
                symbol: order.symbol,
                price: formatPrice(order.limitPrice, quote.prevClose),
              }),
            });
          }
          for (const alert of state.alerts) {
            if (alert.status !== "active" || alert.symbol !== quote.symbol) continue;
            const hit = alert.op === "above" ? quote.last >= alert.price : quote.last <= alert.price;
            if (!hit) continue;
            store.dispatch(alertTriggered({ id: alert.id, ts: quote.ts }));
            toast({
              tone: "info",
              title: ta("triggeredTitle", { symbol: alert.symbol }),
              description: ta(alert.op === "above" ? "triggeredAbove" : "triggeredBelow", {
                price: formatPrice(alert.price, quote.prevClose),
                last: formatPrice(quote.last, quote.prevClose),
              }),
            });
          }
        }
      }),
    [quotes, store, t, ta],
  );

  return null;
}
