"use client";

import { useMemo } from "react";
import { useQuoteMap } from "@/feed/FeedProvider";
import { getSymbol, type Sector } from "@/lib/symbols";
import { useAppSelector } from "@/store";

export interface Holding {
  symbol: string;
  sector: Sector;
  qty: number;
  avgCost: number;
  last: number;
  prevClose: number;
  value: number;
  cost: number;
  pnl: number;
  pnlPct: number;
  dayPnl: number;
  weight: number;
}

/** Positions valued against the live feed, refreshed about once a second. */
export function usePortfolio() {
  const portfolio = useAppSelector((s) => s.portfolio);
  const quotes = useQuoteMap(1000);

  return useMemo(() => {
    const rows: Holding[] = [];
    let invested = 0;
    let dayPnl = 0;
    let cost = 0;
    for (const [symbol, position] of Object.entries(portfolio.positions)) {
      const meta = getSymbol(symbol);
      if (!meta) continue;
      const quote = quotes.get(symbol);
      const last = quote?.last ?? meta.prevClose;
      const value = position.qty * last;
      const positionCost = position.qty * position.avgCost;
      const day = position.qty * (last - meta.prevClose);
      invested += value;
      dayPnl += day;
      cost += positionCost;
      rows.push({
        symbol,
        sector: meta.sector,
        qty: position.qty,
        avgCost: position.avgCost,
        last,
        prevClose: meta.prevClose,
        value,
        cost: positionCost,
        pnl: value - positionCost,
        pnlPct: positionCost ? value / positionCost - 1 : 0,
        dayPnl: day,
        weight: 0,
      });
    }
    for (const row of rows) row.weight = invested ? row.value / invested : 0;
    rows.sort((a, b) => b.value - a.value);
    const total = invested + portfolio.cash;
    return {
      holdings: rows,
      cash: portfolio.cash,
      invested,
      total,
      dayPnl,
      dayPnlPct: total - dayPnl ? dayPnl / (total - dayPnl) : 0,
      totalPnl: invested - cost,
      totalPnlPct: cost ? invested / cost - 1 : 0,
    };
  }, [portfolio, quotes]);
}
