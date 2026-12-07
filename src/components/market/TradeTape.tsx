"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useQuote, useTrades } from "@/feed/FeedProvider";
import { formatInt, formatPrice, formatTime } from "@/lib/format";
import { cn } from "@/ui/cn";

export function TradeTape({ symbol }: { symbol: string }) {
  const t = useTranslations("trade");
  const locale = useLocale();
  const trades = useTrades(symbol);
  const reference = useQuote(symbol)?.prevClose ?? 1;

  return (
    <div>
      <div aria-hidden className="grid grid-cols-3 px-4 py-2 text-[11px] font-medium text-muted">
        <span className="text-start">{t("time")}</span>
        <span className="text-end">{t("price")}</span>
        <span className="text-end">{t("size")}</span>
      </div>
      {trades.length === 0 ? (
        <p className="px-4 py-8 text-center text-[13px] text-muted">{t("waitingTrades")}</p>
      ) : (
        <ul className="thin-scroll max-h-[27.5rem] overflow-y-auto pb-2" aria-label={t("recentTrades")}>
          {trades.map((trade, i) => {
            const Icon = trade.side === "buy" ? ArrowUp : ArrowDown;
            return (
              <li
                key={trade.id}
                className={cn(
                  "grid h-7 grid-cols-3 items-center px-4 text-xs transition-colors hover:bg-surface-2",
                  i === 0 && (trade.side === "buy" ? "flash-up" : "flash-down"),
                )}
              >
                <span className="num text-start text-muted">{formatTime(trade.ts, locale)}</span>
                <span className={cn("num inline-flex items-center justify-end gap-1 font-medium", trade.side === "buy" ? "text-up" : "text-down")}>
                  <Icon aria-hidden className="size-3" />
                  <span className="sr-only">{t(trade.side === "buy" ? "buyerInitiated" : "sellerInitiated")}</span>
                  {formatPrice(trade.price, reference)}
                </span>
                <span className="num text-end text-ink">{formatInt(trade.size)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
