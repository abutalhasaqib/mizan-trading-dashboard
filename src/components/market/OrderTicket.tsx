"use client";

import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useQuote } from "@/feed/FeedProvider";
import { formatInt, formatMoney, formatPrice } from "@/lib/format";
import { validateTicket } from "@/lib/orderRules";
import { priceDecimals, tickSize } from "@/lib/symbols";
import { selectAvailableShares, selectBuyingPower, useAppSelector } from "@/store";
import type { OrderType, Side } from "@/store/slices";
import { Button } from "@/ui/Button";
import { cn } from "@/ui/cn";
import { Dialog } from "@/ui/Dialog";
import { Field } from "@/ui/Field";
import { Segmented } from "@/ui/Segmented";
import { usePlaceOrder } from "./useOrders";

function Stepper({ onStep, labels }: { onStep: (delta: 1 | -1) => void; labels: [string, string] }) {
  const cls =
    "inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line-strong bg-surface text-muted transition-colors duration-150 hover:border-muted hover:bg-surface-2 hover:text-ink active:translate-y-px";
  return (
    <>
      <button type="button" aria-label={labels[0]} className={cls} onClick={() => onStep(-1)}>
        <Minus aria-hidden className="size-4" />
      </button>
      <button type="button" aria-label={labels[1]} className={cls} onClick={() => onStep(1)}>
        <Plus aria-hidden className="size-4" />
      </button>
    </>
  );
}

function Line({ label, value, strong }: { label: string; value: React.ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className={cn("num text-end text-[13px] text-ink", strong && "text-[15px] font-semibold")}>{value}</dd>
    </div>
  );
}

export function OrderTicket({
  symbol,
  picked,
}: {
  symbol: string;
  /** A price chosen in the order book; `nonce` lets the same price be picked twice. */
  picked: { price: number; nonce: number } | null;
}) {
  const t = useTranslations("ticket");
  const tc = useTranslations("common");
  const quote = useQuote(symbol);
  const buyingPower = useAppSelector(selectBuyingPower);
  const availableShares = useAppSelector((s) => selectAvailableShares(s, symbol));

  const [side, setSide] = useState<Side>("buy");
  const [type, setType] = useState<OrderType>("market");
  const [qty, setQty] = useState("");
  const [limitPrice, setLimitPrice] = useState("");
  // Errors appear only after a field has been used, so the form does not open covered in red.
  const [touched, setTouched] = useState({ qty: false, limitPrice: false });
  const [reviewing, setReviewing] = useState(false);

  const prevClose = quote?.prevClose ?? 1;
  const decimals = priceDecimals(prevClose);
  const marketPrice = quote ? (side === "buy" ? quote.ask : quote.bid) : 0;

  // A price picked in the order book switches the ticket to a limit order at that price.
  // Adjusting state while rendering avoids the extra pass an effect would cause.
  const [appliedPick, setAppliedPick] = useState(picked?.nonce ?? null);
  if (picked && picked.nonce !== appliedPick) {
    setAppliedPick(picked.nonce);
    setType("limit");
    setLimitPrice(picked.price.toFixed(decimals));
  }

  const result = validateTicket({ side, type, qty, limitPrice, marketPrice, prevClose, buyingPower, availableShares });
  const maxQty = side === "buy" ? Math.floor(buyingPower / (result.price || marketPrice || 1)) : availableShares;

  const place = usePlaceOrder(() => {
    setReviewing(false);
    setQty("");
    setTouched({ qty: false, limitPrice: false });
  });

  function chooseType(next: OrderType) {
    setType(next);
    if (next === "limit" && limitPrice === "" && quote) setLimitPrice(quote.last.toFixed(decimals));
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setTouched({ qty: true, limitPrice: true });
    if (result.valid) setReviewing(true);
  }

  function confirm() {
    place.mutate({
      symbol,
      side,
      type,
      qty: result.qty,
      ...(type === "limit" ? { limitPrice: result.price } : {}),
    });
  }

  const errorText = (code: string | undefined) =>
    code
      ? t(`errors.${code}`, {
          buyingPower: formatMoney(buyingPower),
          shares: formatInt(availableShares),
          tick: tickSize(Number(limitPrice) || prevClose),
          low: formatPrice(prevClose * 0.9, prevClose),
          high: formatPrice(prevClose * 1.1, prevClose),
        })
      : undefined;

  const sideLabel = side === "buy" ? t("buy") : t("sell");

  return (
    <>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 p-4" aria-label={t("formLabel", { symbol })}>
        <Segmented
          size="lg"
          className="w-full"
          label={t("side")}
          value={side}
          onChange={setSide}
          options={[
            { value: "buy", label: t("buy"), tone: "up" },
            { value: "sell", label: t("sell"), tone: "down" },
          ]}
        />
        <Segmented
          className="w-full"
          label={t("orderType")}
          value={type}
          onChange={chooseType}
          options={[
            { value: "market", label: t("market") },
            { value: "limit", label: t("limit") },
          ]}
        />
        <p className="-mt-2 text-xs leading-relaxed text-muted">{t(type === "market" ? "marketHelp" : "limitHelp")}</p>

        {type === "limit" && (
          <div className="flex items-start gap-2">
            <Field
              className="flex-1"
              label={t("limitPrice")}
              numeric
              inputMode="decimal"
              autoComplete="off"
              value={limitPrice}
              suffix="QAR"
              onChange={(e) => setLimitPrice(e.target.value.replace(/[^\d.]/g, ""))}
              onBlur={() => setTouched((s) => ({ ...s, limitPrice: true }))}
              error={touched.limitPrice ? errorText(result.errors.limitPrice) : undefined}
            />
            <div className="mt-[26px] flex gap-2">
              <Stepper
                labels={[t("priceDown"), t("priceUp")]}
                onStep={(d) => {
                  const base = Number(limitPrice) || quote?.last || prevClose;
                  setLimitPrice(Math.max(tickSize(base), base + d * tickSize(base)).toFixed(decimals));
                }}
              />
            </div>
          </div>
        )}

        <div>
          <div className="flex items-start gap-2">
            <Field
              className="flex-1"
              label={t("quantity")}
              hint={
                side === "buy"
                  ? t("maxBuy", { qty: formatInt(maxQty) })
                  : t("maxSell", { qty: formatInt(availableShares) })
              }
              numeric
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              value={qty}
              suffix={t("shares")}
              onChange={(e) => setQty(e.target.value.replace(/[^\d.]/g, ""))}
              onBlur={() => setTouched((s) => ({ ...s, qty: true }))}
              error={touched.qty ? errorText(result.errors.qty) : undefined}
            />
            <div className="mt-[26px] flex gap-2">
              <Stepper
                labels={[t("qtyDown"), t("qtyUp")]}
                onStep={(d) => setQty(String(Math.max(0, (Math.floor(Number(qty)) || 0) + d * 100)))}
              />
            </div>
          </div>
          <div role="group" aria-label={t("quickSize")} className="mt-2 grid grid-cols-4 gap-1.5">
            {[25, 50, 75, 100].map((pct) => (
              <button
                key={pct}
                type="button"
                disabled={maxQty <= 0}
                onClick={() => {
                  setQty(String(Math.floor((maxQty * pct) / 100)));
                  setTouched((s) => ({ ...s, qty: true }));
                }}
                className="num h-8 cursor-pointer rounded-md border border-line bg-surface text-xs font-medium text-muted transition-colors duration-150 hover:border-accent hover:bg-accent-soft hover:text-accent disabled:pointer-events-none disabled:opacity-40"
              >
                {pct === 100 ? t("max") : `${pct}%`}
              </button>
            ))}
          </div>
        </div>

        <dl className="flex flex-col gap-1.5 rounded-lg bg-surface-2 p-3">
          <Line label={type === "market" ? t("estPrice") : t("limitPrice")} value={result.price ? formatPrice(result.price, prevClose) : "—"} />
          <Line label={side === "buy" ? t("buyingPower") : t("sharesHeld")} value={side === "buy" ? formatMoney(buyingPower) : formatInt(availableShares)} />
          <div className="my-1 h-px bg-line" />
          <Line strong label={side === "buy" ? t("estCost") : t("estProceeds")} value={<>{formatMoney(result.total)} <span className="font-sans text-xs font-medium text-muted">QAR</span></>} />
        </dl>

        <Button type="submit" size="lg" variant={side === "buy" ? "buy" : "sell"} className="w-full">
          {t("review", { side: sideLabel, symbol })}
        </Button>
      </form>

      <Dialog
        open={reviewing}
        onOpenChange={(open) => !place.isPending && setReviewing(open)}
        title={t("reviewTitle")}
        description={t("reviewBody")}
        closeLabel={tc("close")}
      >
        <dl className="flex flex-col gap-2 rounded-lg bg-surface-2 p-3.5">
          <Line label={t("action")} value={<span className={cn("font-sans font-semibold", side === "buy" ? "text-up" : "text-down")}>{sideLabel} {symbol}</span>} />
          <Line label={t("orderType")} value={<span className="font-sans">{t(type)}</span>} />
          <Line label={t("quantity")} value={formatInt(result.qty)} />
          <Line label={type === "market" ? t("estPrice") : t("limitPrice")} value={formatPrice(result.price, prevClose)} />
          <div className="my-1 h-px bg-line" />
          <Line strong label={side === "buy" ? t("estCost") : t("estProceeds")} value={`${formatMoney(result.total)} QAR`} />
        </dl>
        {type === "market" && <p className="mt-3 text-xs leading-relaxed text-muted">{t("marketWarning")}</p>}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button size="lg" onClick={() => setReviewing(false)} disabled={place.isPending}>
            {t("back")}
          </Button>
          <Button size="lg" variant={side === "buy" ? "buy" : "sell"} onClick={confirm} disabled={place.isPending} aria-busy={place.isPending}>
            {place.isPending ? t("placing") : t("confirm", { side: sideLabel })}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
