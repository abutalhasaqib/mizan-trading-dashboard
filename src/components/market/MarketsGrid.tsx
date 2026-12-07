"use client";

import {
  AllCommunityModule,
  ModuleRegistry,
  themeQuartz,
  type ColDef,
  type GridApi,
  type ICellRendererParams,
} from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { Sparkline } from "@/components/charts/Sparkline";
import { useFeed, useSpark } from "@/feed/FeedProvider";
import type { Quote } from "@/feed/types";
import { direction, formatCompact, formatPrice } from "@/lib/format";
import { getSymbol, type Sector } from "@/lib/symbols";
import { buttonClass } from "@/ui/Button";
import { Change } from "@/ui/Change";
import { WatchButton } from "./WatchButton";

ModuleRegistry.registerModules([AllCommunityModule]);

export interface MarketRow extends Quote {
  name: string;
  sector: Sector;
  sectorLabel: string;
  change: number;
  changePct: number;
}

// The grid reads the same design tokens as the rest of the app, so it follows the theme.
const gridTheme = themeQuartz.withParams({
  backgroundColor: "var(--surface)",
  foregroundColor: "var(--text)",
  borderColor: "var(--border)",
  headerBackgroundColor: "var(--surface)",
  headerTextColor: "var(--muted)",
  rowHoverColor: "var(--surface-2)",
  accentColor: "var(--accent)",
  fontFamily: "inherit",
  fontSize: 13,
  headerFontSize: 12,
  headerFontWeight: 500,
  rowHeight: 52,
  headerHeight: 40,
  wrapperBorder: false,
  wrapperBorderRadius: 0,
  columnBorder: false,
});

function SymbolCell({ data }: ICellRendererParams<MarketRow>) {
  if (!data) return null;
  return (
    <div className="flex h-full flex-col justify-center leading-tight">
      <span className="text-[13px] font-semibold text-ink">{data.symbol}</span>
      <span className="truncate text-xs text-muted">{data.name}</span>
    </div>
  );
}

function ChangeCell({ data }: ICellRendererParams<MarketRow>) {
  if (!data) return null;
  return (
    <div className="flex h-full items-center justify-end">
      <Change value={data.change} percent={data.changePct} showValue={false} pill />
    </div>
  );
}

/** Where the last price sits between the day's low and high. */
function RangeCell({ data }: ICellRendererParams<MarketRow>) {
  if (!data) return null;
  const span = data.high - data.low || 1;
  const position = Math.min(1, Math.max(0, (data.last - data.low) / span));
  return (
    <div className="flex h-full flex-col justify-center gap-1.5 leading-none" dir="ltr">
      <div className="relative h-1 w-full rounded-full bg-surface-3">
        <span
          className="absolute top-1/2 block size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-ink"
          style={{ left: `${position * 100}%` }}
        />
      </div>
      <div className="num flex justify-between text-[11px] text-muted">
        <span>{formatPrice(data.low, data.prevClose)}</span>
        <span>{formatPrice(data.high, data.prevClose)}</span>
      </div>
    </div>
  );
}

function TrendCell({ data }: ICellRendererParams<MarketRow>) {
  const spark = useSpark(data?.symbol ?? "");
  if (!data) return null;
  return (
    <div className="flex h-full items-center">
      <Sparkline points={spark} tone={direction(data.change)} width={88} height={26} />
    </div>
  );
}

function ActionsCell({ data, context }: ICellRendererParams<MarketRow, unknown, { tradeLabel: string }>) {
  if (!data) return null;
  return (
    <div className="flex h-full items-center justify-end gap-1">
      <WatchButton symbol={data.symbol} size="sm" />
      {/* Revealed on row hover and on keyboard focus, so it is never hover-only. */}
      <Link
        href={`/trade/${data.symbol}`}
        onClick={(e) => e.stopPropagation()}
        className={buttonClass("primary", "sm", "opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100")}
      >
        {context.tradeLabel}
      </Link>
    </div>
  );
}

export function toRow(quote: Quote, locale: string, sectorLabel: (s: Sector) => string): MarketRow {
  const meta = getSymbol(quote.symbol);
  const change = quote.last - quote.prevClose;
  const sector = meta?.sector ?? "banks";
  return {
    ...quote,
    name: (locale === "ar" ? meta?.nameAr : meta?.name) ?? quote.symbol,
    sector,
    sectorLabel: sectorLabel(sector),
    change,
    changePct: change / quote.prevClose,
  };
}

export function MarketsGrid({
  search,
  sector,
  watchedOnly,
  watchlist,
}: {
  search: string;
  sector: Sector | "all";
  watchedOnly: boolean;
  watchlist: string[];
}) {
  const t = useTranslations("markets");
  const ts = useTranslations("sectors");
  const locale = useLocale();
  const router = useRouter();
  const { store } = useFeed();
  const apiRef = useRef<GridApi<MarketRow> | null>(null);
  const filters = useRef({ sector, watchedOnly, watchlist });

  // Rows are handed to the grid once; after that, only changed rows are sent.
  const [rowData] = useState(() => store.getAll().map((q) => toRow(q, locale, ts)));

  useEffect(() => {
    apiRef.current?.setGridOption("rowData", store.getAll().map((q) => toRow(q, locale, ts)));
    return store.subscribeBatch((changed) => {
      apiRef.current?.applyTransactionAsync({ update: changed.map((q) => toRow(q, locale, ts)) });
    });
  }, [store, locale, ts]);

  useEffect(() => {
    filters.current = { sector, watchedOnly, watchlist };
    apiRef.current?.onFilterChanged();
  }, [sector, watchedOnly, watchlist]);

  const columns = useMemo<ColDef<MarketRow>[]>(() => {
    const price: ColDef<MarketRow> = {
      type: "rightAligned",
      cellClass: "num",
      valueFormatter: (p) => (p.data ? formatPrice(p.value as number, p.data.prevClose) : ""),
      width: 94,
    };
    return [
      { field: "symbol", headerName: t("col.symbol"), cellRenderer: SymbolCell, minWidth: 190, flex: 1.4, getQuickFilterText: (p) => `${p.data?.symbol} ${p.data?.name}` },
      { field: "last", headerName: t("col.last"), ...price, enableCellChangeFlash: true, cellClass: "num font-medium" },
      { field: "changePct", headerName: t("col.change"), cellRenderer: ChangeCell, type: "rightAligned", width: 118, sort: "desc" },
      { field: "bid", headerName: t("col.bid"), ...price },
      { field: "ask", headerName: t("col.ask"), ...price },
      { field: "volume", headerName: t("col.volume"), type: "rightAligned", cellClass: "num", width: 94, valueFormatter: (p) => formatCompact(p.value as number) },
      { colId: "range", headerName: t("col.range"), cellRenderer: RangeCell, width: 172, sortable: false },
      { colId: "trend", headerName: t("col.trend"), cellRenderer: TrendCell, width: 112, sortable: false },
      { field: "sectorLabel", headerName: t("col.sector"), width: 124, cellClass: "text-muted" },
      { colId: "actions", headerName: "", cellRenderer: ActionsCell, width: 128, sortable: false, resizable: false, pinned: "right", suppressHeaderMenuButton: true },
    ];
  }, [t]);

  return (
    <div className="h-[calc(100dvh-17.5rem)] min-h-[26rem]">
      <AgGridReact<MarketRow>
        theme={gridTheme}
        rowData={rowData}
        columnDefs={columns}
        context={{ tradeLabel: t("trade") }}
        getRowId={(p) => p.data.symbol}
        rowClass="group/row"
        enableRtl={locale === "ar"}
        quickFilterText={search}
        isExternalFilterPresent={() => filters.current.sector !== "all" || filters.current.watchedOnly}
        doesExternalFilterPass={(node) => {
          const f = filters.current;
          if (!node.data) return false;
          if (f.sector !== "all" && node.data.sector !== f.sector) return false;
          return !f.watchedOnly || f.watchlist.includes(node.data.symbol);
        }}
        suppressCellFocus={false}
        animateRows
        overlayNoRowsTemplate={`<span class="text-sm text-muted">${t("noMatches")}</span>`}
        onGridReady={(e) => {
          apiRef.current = e.api;
        }}
        onRowClicked={(e) => e.data && router.push(`/trade/${e.data.symbol}`)}
        onCellKeyDown={(e) => {
          const key = (e.event as KeyboardEvent | undefined)?.key;
          if (key === "Enter" && e.data) router.push(`/trade/${e.data.symbol}`);
        }}
      />
    </div>
  );
}
