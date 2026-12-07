"use client";

import { Bell, ChevronsUpDown } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { CandleChart } from "@/components/charts/CandleChart";
import { LiveChange, LivePrice } from "@/components/market/LivePrice";
import { OrderBook } from "@/components/market/OrderBook";
import { OrderTicket } from "@/components/market/OrderTicket";
import { TradeTape } from "@/components/market/TradeTape";
import { WatchButton } from "@/components/market/WatchButton";
import { useSymbolName } from "@/components/market/useSymbolName";
import { usePalette } from "@/components/shell/PaletteContext";
import { useQuote } from "@/feed/FeedProvider";
import { formatCompact, formatInt, formatMoney, formatPrice } from "@/lib/format";
import { getSymbol } from "@/lib/symbols";
import { useAppSelector } from "@/store";
import { buttonClass } from "@/ui/Button";
import { Badge, Card, CardHeader } from "@/ui/Card";
import { Change } from "@/ui/Change";
import { Tip } from "@/ui/Tip";

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex min-w-24 flex-col gap-0.5 rounded-lg px-3 py-2 transition-colors duration-150 hover:bg-surface-2">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="num text-[13px] font-medium text-ink">{value}</dd>
    </div>
  );
}

function PositionCard({ symbol }: { symbol: string }) {
  const t = useTranslations("trade");
  const position = useAppSelector((s) => s.portfolio.positions[symbol]);
  const quote = useQuote(symbol);
  if (!position || !quote) {
    return <p className="px-4 py-6 text-center text-[13px] text-muted">{t("noPosition", { symbol })}</p>;
  }
  const value = position.qty * quote.last;
  const pnl = value - position.qty * position.avgCost;
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 p-4">
      <div>
        <dt className="text-xs text-muted">{t("shares")}</dt>
        <dd className="num text-sm font-medium text-ink">{formatInt(position.qty)}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted">{t("avgCost")}</dt>
        <dd className="num text-sm font-medium text-ink">{formatPrice(position.avgCost, quote.prevClose)}</dd>
      </div>
      <div className="col-span-2">
        <dt className="text-xs text-muted">{t("marketValue")}</dt>
        <dd className="num text-sm font-medium text-ink">{formatMoney(value)}</dd>
      </div>
      <div className="col-span-2">
        <dt className="text-xs text-muted">{t("unrealised")}</dt>
        <dd className="text-sm">
          <Change value={pnl} percent={pnl / (position.qty * position.avgCost)} />
        </dd>
      </div>
    </dl>
  );
}

export function TradeView({ symbol }: { symbol: string }) {
  const t = useTranslations("trade");
  const ts = useTranslations("sectors");
  const name = useSymbolName();
  const { setOpen } = usePalette();
  const quote = useQuote(symbol);
  const meta = getSymbol(symbol);
  const [picked, setPicked] = useState<{ price: number; nonce: number } | null>(null);
  const ref = quote?.prevClose ?? 1;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Tip label={t("changeSymbol")}>
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  aria-label={t("changeSymbolFrom", { symbol })}
                  className="group -ms-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-0.5 transition-colors duration-150 hover:bg-surface-2"
                >
                  <h1 className="text-xl font-semibold tracking-tight text-ink md:text-2xl">{symbol}</h1>
                  <ChevronsUpDown aria-hidden className="size-4 text-muted transition-colors group-hover:text-ink" />
                </button>
              </Tip>
              {meta && <Badge>{ts(meta.sector)}</Badge>}
            </div>
            <p className="truncate text-[13px] text-muted">{name(symbol)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end">
            <LivePrice symbol={symbol} className="text-2xl font-semibold text-ink md:text-[28px]" />
            <LiveChange symbol={symbol} showValue className="text-[13px]" />
          </div>
          <div className="flex items-center gap-1 border-s border-line ps-3">
            <WatchButton symbol={symbol} />
            <Link href={`/alerts?symbol=${symbol}`} className={buttonClass("secondary", "md")}>
              <Bell aria-hidden className="size-4" />
              <span className="hidden sm:inline">{t("setAlert")}</span>
              <span className="sr-only sm:hidden">{t("setAlert")}</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <dl className="thin-scroll flex gap-1 overflow-x-auto border-b border-line p-1.5">
            <Stat label={t("open")} value={quote ? formatPrice(quote.open, ref) : "—"} />
            <Stat label={t("high")} value={quote ? formatPrice(quote.high, ref) : "—"} />
            <Stat label={t("low")} value={quote ? formatPrice(quote.low, ref) : "—"} />
            <Stat label={t("prevClose")} value={quote ? formatPrice(quote.prevClose, ref) : "—"} />
            <Stat label={t("bid")} value={quote ? formatPrice(quote.bid, ref) : "—"} />
            <Stat label={t("ask")} value={quote ? formatPrice(quote.ask, ref) : "—"} />
            <Stat label={t("volume")} value={quote ? formatCompact(quote.volume) : "—"} />
          </dl>
          <CandleChart symbol={symbol} />
        </Card>

        <Card className="xl:col-span-4 xl:row-span-2 xl:self-start">
          <CardHeader title={t("ticketTitle")} description={t("ticketHelp")} />
          <OrderTicket key={symbol} symbol={symbol} picked={picked} />
          <div className="border-t border-line">
            <h3 className="px-4 pt-3 text-[13px] font-semibold text-ink">{t("yourPosition")}</h3>
            <PositionCard symbol={symbol} />
          </div>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader title={t("orderBook")} description={t("orderBookHelp")} />
          <OrderBook symbol={symbol} onPick={(price) => setPicked({ price, nonce: Date.now() })} />
        </Card>
        <Card className="xl:col-span-4">
          <CardHeader title={t("recentTrades")} />
          <TradeTape symbol={symbol} />
        </Card>
      </div>
    </>
  );
}
