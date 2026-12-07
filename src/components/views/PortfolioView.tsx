"use client";

import { useQuery } from "@tanstack/react-query";
import { BriefcaseBusiness } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Donut } from "@/components/charts/Donut";
import { RangeTabs } from "@/components/charts/RangeTabs";
import { ValueChart } from "@/components/charts/ValueChart";
import { usePortfolio, type Holding } from "@/components/market/usePortfolio";
import { useSymbolName } from "@/components/market/useSymbolName";
import { api } from "@/lib/api";
import { formatInt, formatMoney, formatPrice } from "@/lib/format";
import type { Range } from "@/lib/ranges";
import { buttonClass } from "@/ui/Button";
import { Card, CardHeader, EmptyState } from "@/ui/Card";
import { Change } from "@/ui/Change";
import { cn } from "@/ui/cn";
import { Currency, PageHeader, StatCard } from "./PageHeader";

type SortKey = "value" | "pnl" | "dayPnl" | "symbol";

const th = "px-4 py-2.5 text-xs font-medium whitespace-nowrap text-muted";
const td = "px-4 py-3 whitespace-nowrap";

function HoldingsTable({ holdings }: { holdings: Holding[] }) {
  const t = useTranslations("portfolio");
  const name = useSymbolName();
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "value", dir: -1 });

  const rows = useMemo(() => {
    const sorted = holdings.slice();
    sorted.sort((a, b) =>
      sort.key === "symbol" ? a.symbol.localeCompare(b.symbol) * sort.dir : (a[sort.key] - b[sort.key]) * sort.dir,
    );
    return sorted;
  }, [holdings, sort]);

  // Sortable headers are real buttons and report their state through aria-sort.
  const header = (key: SortKey, label: string, end = true, className?: string) => (
    <th
      scope="col"
      aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}
      className={cn(th, end ? "text-end" : "text-start", className)}
    >
      <button
        type="button"
        onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : key === "symbol" ? 1 : -1 }))}
        className="inline-flex cursor-pointer items-center gap-1 rounded transition-colors hover:text-ink"
      >
        {label}
        <span aria-hidden className={cn("text-[10px]", sort.key !== key && "opacity-0")}>
          {sort.dir === 1 ? "▲" : "▼"}
        </span>
      </button>
    </th>
  );

  return (
    <div className="thin-scroll overflow-x-auto">
      <table className="w-full min-w-max text-[13px]">
        <caption className="sr-only">{t("holdingsCaption")}</caption>
        <thead>
          <tr className="border-b border-line">
            {header("symbol", t("col.symbol"), false)}
            <th scope="col" className={cn(th, "hidden text-end sm:table-cell")}>{t("col.qty")}</th>
            <th scope="col" className={cn(th, "hidden text-end md:table-cell")}>{t("col.avgCost")}</th>
            <th scope="col" className={cn(th, "text-end")}>{t("col.last")}</th>
            {header("value", t("col.value"))}
            {header("dayPnl", t("col.dayPnl"), true, "hidden lg:table-cell")}
            {header("pnl", t("col.pnl"))}
            <th scope="col" className={cn(th, "hidden text-start md:table-cell")}>{t("col.weight")}</th>
            <th scope="col" className={th}>
              <span className="sr-only">{t("col.actions")}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((h) => (
            <tr key={h.symbol} className="group border-b border-line transition-colors duration-150 last:border-0 hover:bg-surface-2">
              <th scope="row" className={cn(td, "text-start")}>
                <Link href={`/trade/${h.symbol}`} className="block rounded">
                  <span className="block font-semibold text-ink group-hover:text-accent">{h.symbol}</span>
                  <span className="block max-w-40 truncate text-xs font-normal text-muted">{name(h.symbol)}</span>
                </Link>
              </th>
              <td className={cn(td, "num hidden text-end sm:table-cell")}>{formatInt(h.qty)}</td>
              <td className={cn(td, "num hidden text-end md:table-cell")}>{formatPrice(h.avgCost, h.prevClose)}</td>
              <td className={cn(td, "num text-end")}>{formatPrice(h.last, h.prevClose)}</td>
              <td className={cn(td, "num text-end font-medium")}>{formatMoney(h.value)}</td>
              <td className={cn(td, "hidden text-end lg:table-cell")}>
                <Change value={h.dayPnl} />
              </td>
              <td className={cn(td, "text-end")}>
                <div className="flex flex-col items-end">
                  <Change value={h.pnl} />
                  <Change value={h.pnl} percent={h.pnlPct} showValue={false} className="text-xs [&>svg]:hidden" />
                </div>
              </td>
              <td className={cn(td, "hidden md:table-cell")}>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-3">
                    <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${h.weight * 100}%` }} />
                  </div>
                  <span className="num text-xs text-muted">{(h.weight * 100).toFixed(1)}%</span>
                </div>
              </td>
              <td className={cn(td, "text-end")}>
                <Link
                  href={`/trade/${h.symbol}`}
                  aria-label={t("tradeSymbol", { symbol: h.symbol })}
                  className={buttonClass("secondary", "sm", "md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100")}
                >
                  {t("trade")}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PortfolioView() {
  const t = useTranslations("portfolio");
  const name = useSymbolName();
  const portfolio = usePortfolio();
  const [range, setRange] = useState<Range>("6M");
  const performance = useQuery({ queryKey: ["performance", range], queryFn: () => api.performance(range) });

  const slices = useMemo(() => {
    const top = portfolio.holdings.slice(0, 6).map((h, i) => ({
      key: h.symbol,
      label: `${h.symbol} · ${name(h.symbol)}`,
      value: h.value,
      color: `var(--c${i + 1})`,
    }));
    const rest = portfolio.holdings.slice(6).reduce((s, h) => s + h.value, 0);
    if (rest > 0) top.push({ key: "other", label: t("other"), value: rest, color: "var(--c7)" });
    return top;
  }, [portfolio.holdings, name, t]);

  return (
    <>
      <PageHeader title={t("title")} description={t("subtitle")} />
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <StatCard
          className="col-span-2 sm:col-span-1"
          label={t("totalValue")}
          value={<>{formatMoney(portfolio.total)}<Currency /></>}
          footer={<><Change value={portfolio.dayPnl} percent={portfolio.dayPnlPct} showValue={false} pill /><span>{t("today")}</span></>}
        />
        <StatCard label={t("invested")} value={formatMoney(portfolio.invested)} footer={<span>{t("positions", { count: portfolio.holdings.length })}</span>} />
        <StatCard label={t("cash")} value={formatMoney(portfolio.cash)} footer={<span>{t("cashShare", { pct: ((portfolio.cash / (portfolio.total || 1)) * 100).toFixed(1) })}</span>} />
        <StatCard
          className="col-span-2 sm:col-span-1"
          label={t("unrealised")}
          value={<Change value={portfolio.totalPnl} className="text-xl md:text-[22px] [&>svg]:size-5" />}
          footer={<Change value={portfolio.totalPnl} percent={portfolio.totalPnlPct} showValue={false} pill />}
        />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 md:mt-4 md:gap-4 xl:grid-cols-3">
        <Card className="flex flex-col xl:col-span-2">
          <CardHeader title={t("performance")} actions={<RangeTabs value={range} onChange={setRange} />} />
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
          <CardHeader title={t("byHolding")} />
          <div className="p-4">
            <Donut slices={slices} centerLabel={t("invested")} ariaLabel={t("byHoldingAria")} />
          </div>
        </Card>
      </div>

      <Card className="mt-3 md:mt-4">
        <CardHeader title={t("holdings")} description={t("holdingsHelp")} />
        {portfolio.holdings.length === 0 ? (
          <EmptyState
            icon={<BriefcaseBusiness aria-hidden className="size-4.5" />}
            title={t("emptyTitle")}
            body={t("emptyBody")}
            action={<Link href="/markets" className={buttonClass("primary", "sm")}>{t("browse")}</Link>}
          />
        ) : (
          <HoldingsTable holdings={portfolio.holdings} />
        )}
      </Card>
    </>
  );
}
