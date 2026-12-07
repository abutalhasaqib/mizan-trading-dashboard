"use client";

import { Search, Star, X } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useDeferredValue, useMemo, useState } from "react";
import { Sparkline } from "@/components/charts/Sparkline";
import { LiveChange, LivePrice } from "@/components/market/LivePrice";
import { WatchButton } from "@/components/market/WatchButton";
import { useMediaQuery } from "@/components/market/useMediaQuery";
import { useQuote, useSpark } from "@/feed/FeedProvider";
import { direction } from "@/lib/format";
import { SECTORS, SYMBOLS, type Sector, type SymbolMeta } from "@/lib/symbols";
import { useAppSelector } from "@/store";
import { Card, EmptyState, Skeleton } from "@/ui/Card";
import { cn } from "@/ui/cn";
import { inputClass } from "@/ui/Field";
import { PageHeader } from "./PageHeader";

// The grid is heavy and only needed on larger screens, so it loads on demand.
const MarketsGrid = dynamic(() => import("@/components/market/MarketsGrid").then((m) => m.MarketsGrid), {
  ssr: false,
  loading: () => (
    <div className="flex flex-col gap-2 p-4">
      {Array.from({ length: 9 }, (_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  ),
});

function MarketCard({ meta }: { meta: SymbolMeta }) {
  const locale = useLocale();
  const quote = useQuote(meta.symbol);
  const spark = useSpark(meta.symbol);
  return (
    <li className="relative flex items-center gap-3 border-b border-line px-3 py-3 last:border-0 active:bg-surface-2">
      <Link href={`/trade/${meta.symbol}`} className="absolute inset-0" aria-label={`${meta.symbol}, ${meta.name}`} />
      <div className="relative z-10">
        <WatchButton symbol={meta.symbol} size="sm" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">{meta.symbol}</p>
        <p className="truncate text-xs text-muted">{locale === "ar" ? meta.nameAr : meta.name}</p>
      </div>
      <Sparkline points={spark} tone={quote ? direction(quote.last - quote.prevClose) : "flat"} width={60} height={26} />
      <div className="flex w-22 flex-col items-end gap-0.5">
        <LivePrice symbol={meta.symbol} className="text-sm font-medium text-ink" />
        <LiveChange symbol={meta.symbol} pill />
      </div>
    </li>
  );
}

export function MarketsView() {
  const t = useTranslations("markets");
  const ts = useTranslations("sectors");
  const [search, setSearch] = useState("");
  const [sector, setSector] = useState<Sector | "all">("all");
  const [watchedOnly, setWatchedOnly] = useState(false);
  const watchlist = useAppSelector((s) => s.watchlist);
  const wide = useMediaQuery("(min-width: 768px)");
  // Typing stays responsive even while the grid re-filters.
  const deferredSearch = useDeferredValue(search);

  const cards = useMemo(() => {
    const needle = deferredSearch.trim().toLowerCase();
    return SYMBOLS.filter(
      (s) =>
        (sector === "all" || s.sector === sector) &&
        (!watchedOnly || watchlist.includes(s.symbol)) &&
        (!needle || `${s.symbol} ${s.name} ${s.nameAr}`.toLowerCase().includes(needle)),
    );
  }, [deferredSearch, sector, watchedOnly, watchlist]);

  const chip = (active: boolean) =>
    cn(
      "h-8 shrink-0 cursor-pointer rounded-full border px-3 text-[13px] font-medium whitespace-nowrap transition-colors duration-150",
      active
        ? "border-accent bg-accent-soft text-accent"
        : "border-line bg-surface text-muted hover:border-line-strong hover:text-ink",
    );

  return (
    <>
      <PageHeader title={t("title")} description={t("subtitle", { count: SYMBOLS.length })} />
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-3">
          <div className="relative sm:max-w-80">
            <Search aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchLabel")}
              className={cn(inputClass, "h-9 ps-9 pe-9 [&::-webkit-search-cancel-button]:hidden")}
            />
            {search && (
              <button
                type="button"
                aria-label={t("clearSearch")}
                onClick={() => setSearch("")}
                className="absolute end-1.5 top-1/2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-ink"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            )}
          </div>
          <div role="group" aria-label={t("filterLabel")} className="thin-scroll -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-0.5">
            <button type="button" aria-pressed={watchedOnly} onClick={() => setWatchedOnly((v) => !v)} className={cn(chip(watchedOnly), "inline-flex items-center gap-1.5")}>
              <Star aria-hidden className={cn("size-3.5", watchedOnly && "fill-current")} />
              {t("watchedOnly")}
            </button>
            <span aria-hidden className="mx-1 w-px shrink-0 self-stretch bg-line" />
            <button type="button" aria-pressed={sector === "all"} onClick={() => setSector("all")} className={chip(sector === "all")}>
              {t("allSectors")}
            </button>
            {SECTORS.map((s) => (
              <button key={s} type="button" aria-pressed={sector === s} onClick={() => setSector(s)} className={chip(sector === s)}>
                {ts(s)}
              </button>
            ))}
          </div>
        </div>

        {wide ? (
          <MarketsGrid search={deferredSearch} sector={sector} watchedOnly={watchedOnly} watchlist={watchlist} />
        ) : cards.length === 0 ? (
          <EmptyState icon={<Search aria-hidden className="size-4.5" />} title={t("noMatches")} body={t("noMatchesBody")} />
        ) : (
          <ul>
            {cards.map((meta) => (
              <MarketCard key={meta.symbol} meta={meta} />
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
