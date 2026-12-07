"use client";

import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useCallback } from "react";
import { useFeed } from "@/feed/FeedProvider";
import { api } from "@/lib/api";
import { formatInt, formatPrice } from "@/lib/format";
import type { OrderRequest } from "@/lib/orderRules";
import { useAppDispatch, type AppDispatch } from "@/store";
import { fillApplied, orderCancelled, orderFilled, orderPlaced, orderRestored, type Order } from "@/store/slices";
import { toast } from "@/ui/Toast";

export function fillOrder(dispatch: AppDispatch, order: Order, price: number, ts: number) {
  dispatch(orderFilled({ id: order.id, price, ts }));
  dispatch(fillApplied({ symbol: order.symbol, side: order.side, qty: order.qty, price }));
}

/** Cancels an order and offers an undo, so a slip is cheap to recover from. */
export function useCancelOrder() {
  const t = useTranslations("orders");
  const tc = useTranslations("common");
  const dispatch = useAppDispatch();
  return useCallback(
    (order: Order) => {
      dispatch(orderCancelled(order.id));
      toast({
        tone: "info",
        title: t("cancelledTitle"),
        description: t("cancelledBody", { id: order.id }),
        action: { label: tc("undo"), onClick: () => dispatch(orderRestored(order.id)) },
      });
    },
    [dispatch, t, tc],
  );
}

/** Sends an order to the API, then simulates the fill against the live feed. */
export function usePlaceOrder(onDone?: () => void) {
  const t = useTranslations("orders");
  const tc = useTranslations("common");
  const dispatch = useAppDispatch();
  const { store } = useFeed();
  const cancel = useCancelOrder();

  return useMutation({
    mutationFn: (request: OrderRequest) => api.placeOrder(request).then((res) => ({ res, request })),
    onSuccess: ({ res, request }) => {
      const order: Order = { ...request, id: res.id, status: "open", createdAt: res.acceptedAt };
      dispatch(orderPlaced(order));
      const quote = store.getQuote(order.symbol);
      const sideLabel = t(order.side);
      if (order.type === "market" && quote) {
        const price = order.side === "buy" ? quote.ask : quote.bid;
        fillOrder(dispatch, order, price, Date.now());
        toast({
          tone: "success",
          title: t("filledTitle"),
          description: t("filledBody", {
            side: sideLabel,
            qty: formatInt(order.qty),
            symbol: order.symbol,
            price: formatPrice(price, quote.prevClose),
          }),
        });
      } else {
        toast({
          tone: "success",
          title: t("placedTitle"),
          description: t("placedBody", {
            side: sideLabel,
            qty: formatInt(order.qty),
            symbol: order.symbol,
            price: formatPrice(order.limitPrice ?? 0, quote?.prevClose),
          }),
          action: { label: t("cancelOrder"), onClick: () => cancel(order) },
        });
      }
      onDone?.();
    },
    onError: () => {
      toast({ tone: "error", title: t("failedTitle"), description: tc("tryAgain") });
    },
  });
}
