"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { useBook, useQuote } from "@/feed/FeedProvider";
import type { BookLevel } from "@/feed/types";
import { formatCompact, formatPrice } from "@/lib/format";
import { Skeleton } from "@/ui/Card";
import { cn } from "@/ui/cn";

interface Row extends BookLevel {
  cumulative: number;
}

function withCumulative(levels: BookLevel[]): Row[] {
  let running = 0;
  return levels.map((l) => ({ ...l, cumulative: (running += l.size) }));
}

function Level({
  row,
  side,
  max,
  reference,
  onPick,
  label,
}: {
  row: Row;
  side: "bid" | "ask";
  max: number;
  reference: number;
  onPick: (price: number) => void;
  label: string;
}) {
  return (
    <li>
      {/* Each level is a button: picking a price is faster and less error-prone than typing it. */}
      <button
        type="button"
        onClick={() => onPick(row.price)}
        aria-label={label}
        className="group relative grid h-7 w-full cursor-pointer grid-cols-3 items-center px-4 text-xs transition-colors duration-100 hover:bg-surface-2"
      >
        <span
          aria-hidden
          className={cn("absolute inset-y-px end-0 transition-[width] duration-200", side === "bid" ? "bg-up-soft" : "bg-down-soft")}
          style={{ width: `${(row.cumulative / max) * 100}%` }}
        />
        <span className={cn("num relative text-start font-medium", side === "bid" ? "text-up" : "text-down")}>
          {formatPrice(row.price, reference)}
        </span>
        <span className="num relative text-end text-ink">{formatCompact(row.size)}</span>
        <span className="num relative text-end text-muted">{formatCompact(row.cumulative)}</span>
      </button>
    </li>
  );
}

export function OrderBook({ symbol, onPick }: { symbol: string; onPick: (price: number) => void }) {
  const t = useTranslations("trade");
  const book = useBook(symbol);
  const quote = useQuote(symbol);
  const reference = quote?.prevClose ?? 1;

  const { asks, bids, max } = useMemo(() => {
    const a = withCumulative(book?.asks ?? []);
    const b = withCumulative(book?.bids ?? []);
    return { asks: a.slice().reverse(), bids: b, max: Math.max(a.at(-1)?.cumulative ?? 1, b.at(-1)?.cumulative ?? 1) };
  }, [book]);

  if (!book) {
    return (
      <div className="flex flex-col gap-1.5 p-4" aria-busy="true">
        {Array.from({ length: 12 }, (_, i) => (
          <Skeleton key={i} className="h-5 w-full" />
        ))}
      </div>
    );
  }

  const spread = book.asks[0].price - book.bids[0].price;
  return (
    <div className="pb-2">
      <div aria-hidden className="grid grid-cols-3 px-4 py-2 text-[11px] font-medium text-muted">
        <span className="text-start">{t("price")}</span>
        <span className="text-end">{t("size")}</span>
        <span className="text-end">{t("total")}</span>
      </div>
      <ul aria-label={t("asks")}>
        {asks.map((row) => (
          <Level key={row.price} row={row} side="ask" max={max} reference={reference} onPick={onPick}
            label={t("levelAsk", { price: formatPrice(row.price, reference), size: formatCompact(row.size) })} />
        ))}
      </ul>
      <div className="my-1 flex items-center justify-between border-y border-line bg-surface-2/60 px-4 py-1.5 text-xs">
        <span className="text-muted">{t("spread")}</span>
        <span className="num font-medium text-ink">
          {formatPrice(spread, reference)}
          <span className="ms-1.5 text-muted">({((spread / book.bids[0].price) * 100).toFixed(2)}%)</span>
        </span>
      </div>
      <ul aria-label={t("bids")}>
        {bids.map((row) => (
          <Level key={row.price} row={row} side="bid" max={max} reference={reference} onPick={onPick}
            label={t("levelBid", { price: formatPrice(row.price, reference), size: formatCompact(row.size) })} />
        ))}
      </ul>
    </div>
  );
}
