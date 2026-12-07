"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Banknote, ChartNoAxesCombined, TrendingUp, Wallet } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Donut, type Slice } from "@/components/charts/Donut";
import { RangeTabs } from "@/components/charts/RangeTabs";
import { ValueChart } from "@/components/charts/ValueChart";
import { OrdersTable } from "@/components/market/OrdersTable";
import { usePortfolio } from "@/components/market/usePortfolio";
import { useSymbolName } from "@/components/market/useSymbolName";
import { WatchlistList } from "@/components/shell/Watchlist";
import { useAllQuotes } from "@/feed/FeedProvider";
import { api } from "@/lib/api";
import { formatMoney, formatPrice } from "@/lib/format";
import type { Range } from "@/lib/ranges";
import { SECTORS } from "@/lib/symbols";
import { selectBuyingPower, selectReservedCash, useAppSelector } from "@/store";
import { buttonClass } from "@/ui/Button";
import { Card, CardHeader } from "@/ui/Card";
import { Change } from "@/ui/Change";
import { cn } from "@/ui/cn";
import { Segmented } from "@/ui/Segmented";
import { Currency, PageHeader, StatCard } from "./PageHeader";

function ViewAll({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[13px] font-medium text-accent transition-colors hover:bg-accent-soft"
    >
      {label}
      <ArrowRight aria-hidden className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
    </Link>
  );
}

function Movers() {
  const t = useTranslations("overview");
  const name = useSymbolName();
  const [mode, setMode] = useState<"gainers" | "losers">("gainers");
  const quotes = useAllQuotes(1500);
  const rows = useMemo(() => {
    const ranked = quotes
      .map((q) => ({ q, pct: q.last / q.prevClose - 1 }))
      .sort((a, b) => (mode === "gainers" ? b.pct - a.pct : a.pct - b.pct))
      .slice(0, 5);
    const max = Math.max(...ranked.map((r) => Math.abs(r.pct)), 0.0001);
    return ranked.map((r) => ({ ...r, share: Math.abs(r.pct) / max }));
  }, [quotes, mode]);

  return (
    <Card>
      <CardHeader
        title={t("movers")}
        actions={
          <Segmented
            size="sm"
            label={t("movers")}
            value={mode}
            onChange={setMode}
            options={[
              { value: "gainers", label: t("gainers") },
              { value: "losers", label: t("losers") },
            ]}
          />
        }
      />
      <ul className="p-2">
        {rows.map(({ q, pct, share }) => (
          <li key={q.symbol}>
            <Link
              href={`/trade/${q.symbol}`}
              className="group relative flex items-center gap-3 overflow-hidden rounded-lg px-2 py-2 transition-colors duration-150 hover:bg-surface-2"
            >
              {/* Bar length compares the size of each move at a glance. */}
              <span
                aria-hidden
                className={cn("absolute inset-y-1 start-0 rounded-md opacity-60 transition-[width] duration-500", pct >= 0 ? "bg-up-soft" : "bg-down-soft")}
                style={{ width: `${Math.max(4, share * 100)}%` }}
              />
              <span className="relative min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-ink">{q.symbol}</span>
                <span className="block truncate text-xs text-muted">{name(q.symbol)}</span>
              </span>
              <span className="num relative text-[13px] text-ink">{formatPrice(q.last, q.prevClose)}</span>
              <Change value={pct} percent={pct} showValue={false} pill className="relative w-20 justify-end" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function OverviewView() {
  const t = useTranslations("overview");
  const ts = useTranslations("sectors");
  const to = useTranslations("orders");
  const portfolio = usePortfolio();
  const buyingPower = useAppSelector(selectBuyingPower);
  const reserved = useAppSelector(selectReservedCash);
  const orders = useAppSelector((s) => s.orders);
  const watchlistOpen = useAppSelector((s) => s.prefs.watchlistOpen);
  const [range, setRange] = useState<Range>("3M");
  const performance = useQuery({ queryKey: ["performance", range], queryFn: () => api.performance(range) });

  const slices = useMemo(() => {
    const bySector = new Map<string, number>();
    for (const h of portfolio.holdings) bySector.set(h.sector, (bySector.get(h.sector) ?? 0) + h.value);
    const list: Slice[] = SECTORS.filter((s) => bySector.has(s)).map((s, i) => ({
      key: s,
      label: ts(s),
      value: bySector.get(s) ?? 0,
      color: `var(--c${(i % 6) + 1})`,
    }));
    list.push({ key: "cash", label: t("cash"), value: portfolio.cash, color: "var(--c7)" });
    return list.sort((a, b) => b.value - a.value);
  }, [portfolio.holdings, portfolio.cash, ts, t]);

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("subtitle")}
        actions={
          <Link href="/trade/QNBK" className={buttonClass("primary", "md")}>
            {t("newOrder")}
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <StatCard
          className="col-span-2 sm:col-span-1"
          label={t("portfolioValue")}
          icon={<Wallet aria-hidden className="size-4" />}
          value={
            <>
              {formatMoney(portfolio.total)}
              <Currency />
            </>
          }
          footer={
            <>
              <Change value={portfolio.dayPnl} percent={portfolio.dayPnlPct} showValue={false} pill />
              <span>{t("today")}</span>
            </>
          }
        />
        <StatCard
          label={t("dayPnl")}
          icon={<TrendingUp aria-hidden className="size-4" />}
          value={<Change value={portfolio.dayPnl} className="text-xl md:text-[22px] [&>svg]:size-5" />}
          footer={<span>{t("sinceClose")}</span>}
        />
        <StatCard
          label={t("buyingPower")}
          icon={<Banknote aria-hidden className="size-4" />}
          value={formatMoney(buyingPower)}
          footer={<span>{reserved > 0 ? t("reserved", { amount: formatMoney(reserved) }) : t("availableNow")}</span>}
        />
        <StatCard
          className="col-span-2 sm:col-span-1"
          label={t("totalReturn")}
          icon={<ChartNoAxesCombined aria-hidden className="size-4" />}
          value={<Change value={portfolio.totalPnl} className="text-xl md:text-[22px] [&>svg]:size-5" />}
          footer={
            <>
              <Change value={portfolio.totalPnl} percent={portfolio.totalPnlPct} showValue={false} pill />
              <span>{t("onInvested")}</span>
            </>
          }
        />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 md:mt-4 md:gap-4 xl:grid-cols-3">
        <Card className="flex flex-col xl:col-span-2">
          <CardHeader
            title={t("performance")}
            description={t("performanceHelp")}
            actions={<RangeTabs value={range} onChange={setRange} />}
          />
          <div className="flex flex-1 flex-col p-2">
            <ValueChart
              points={performance.data?.points}
              today={performance.data?.today}
              liveValue={portfolio.total}
              loading={performance.isPending}
              ariaLabel={t("performanceAria", { range, value: formatMoney(portfolio.total) })}
            />
          </div>
        </Card>
        <Card>
          <CardHeader title={t("allocation")} actions={<ViewAll href="/portfolio" label={t("details")} />} />
          <div className="p-4">
            <Donut slices={slices} centerLabel={t("total")} ariaLabel={t("allocationAria")} />
          </div>
        </Card>
      </div>

      <div className={cn("mt-3 grid grid-cols-1 gap-3 md:mt-4 md:gap-4 lg:grid-cols-2", watchlistOpen ? "2xl:grid-cols-3" : "xl:grid-cols-3")}>
        <Movers />
        {/* On wide screens the watchlist lives in the docked panel instead. */}
        <Card className={cn(watchlistOpen && "2xl:hidden")}>
          <CardHeader title={t("watchlist")} actions={<ViewAll href="/markets" label={t("allMarkets")} />} />
          <WatchlistList />
        </Card>
        <Card className={cn("lg:col-span-2", watchlistOpen ? "2xl:col-span-2" : "xl:col-span-1")}>
          <CardHeader title={t("recentOrders")} actions={<ViewAll href="/orders" label={t("allOrders")} />} />
          <OrdersTable orders={orders.slice(0, 5)} compact emptyTitle={to("emptyTitle")} emptyBody={to("emptyBody")} />
        </Card>
      </div>
    </>
  );
}
