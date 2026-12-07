"use client";

import { Star } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Sparkline } from "@/components/charts/Sparkline";
import { LiveChange, LivePrice } from "@/components/market/LivePrice";
import { WatchButton } from "@/components/market/WatchButton";
import { useSymbolName } from "@/components/market/useSymbolName";
import { useQuote, useSpark } from "@/feed/FeedProvider";
import { direction } from "@/lib/format";
import { useAppSelector } from "@/store";
import { buttonClass } from "@/ui/Button";
import { EmptyState } from "@/ui/Card";

function WatchRow({ symbol }: { symbol: string }) {
  const name = useSymbolName();
  const quote = useQuote(symbol);
  const spark = useSpark(symbol);
  const tone = quote ? direction(quote.last - quote.prevClose) : "flat";
  return (
    <li className="group relative flex items-center gap-2 rounded-lg px-2 py-2 transition-colors duration-150 hover:bg-surface-2 focus-within:bg-surface-2">
      {/* The whole row is one link; the star stays a separate control above it. */}
      <Link href={`/trade/${symbol}`} className="absolute inset-0 rounded-lg" aria-label={`${symbol}, ${name(symbol)}`} />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-ink">{symbol}</p>
        <p className="truncate text-xs text-muted">{name(symbol)}</p>
      </div>
      <Sparkline points={spark} tone={tone} width={56} height={24} className="group-hover:hidden group-focus-within:hidden" />
      <div className="relative z-10 hidden group-hover:block group-focus-within:block">
        <WatchButton symbol={symbol} size="sm" />
      </div>
      <div className="flex w-20 flex-col items-end">
        <LivePrice symbol={symbol} className="text-[13px] font-medium text-ink" />
        <LiveChange symbol={symbol} className="text-xs" />
      </div>
    </li>
  );
}

export function WatchlistList() {
  const t = useTranslations("watchlist");
  const symbols = useAppSelector((s) => s.watchlist);
  if (symbols.length === 0) {
    return (
      <EmptyState
        icon={<Star aria-hidden className="size-4.5" />}
        title={t("emptyTitle")}
        body={t("emptyBody")}
        action={
          <Link href="/markets" className={buttonClass("secondary", "sm")}>
            {t("browse")}
          </Link>
        }
      />
    );
  }
  return (
    <ul className="flex flex-col gap-0.5 p-2">
      {symbols.map((symbol) => (
        <WatchRow key={symbol} symbol={symbol} />
      ))}
    </ul>
  );
}

/** Docked at the end edge on wide screens. */
export function WatchlistPanel() {
  const t = useTranslations("watchlist");
  const open = useAppSelector((s) => s.prefs.watchlistOpen);
  const count = useAppSelector((s) => s.watchlist.length);
  if (!open) return null;
  return (
    <aside
      aria-label={t("title")}
      className="sticky top-0 hidden h-dvh w-72 shrink-0 flex-col border-s border-line bg-surface 2xl:flex"
    >
      <div className="flex h-15 items-center justify-between border-b border-line px-4">
        <h2 className="text-sm font-semibold text-ink">{t("title")}</h2>
        <span className="num text-xs text-muted">{count}</span>
      </div>
      <div className="thin-scroll flex-1 overflow-y-auto">
        <WatchlistList />
      </div>
    </aside>
  );
}
