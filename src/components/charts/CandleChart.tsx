"use client";

import { useQuery } from "@tanstack/react-query";
import { CandlestickSeries, HistogramSeries, type ISeriesApi } from "lightweight-charts";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useFeed } from "@/feed/FeedProvider";
import { api } from "@/lib/api";
import { formatPercent, formatPrice } from "@/lib/format";
import type { Range } from "@/lib/ranges";
import { priceDecimals, tickSize } from "@/lib/symbols";
import { Button } from "@/ui/Button";
import { Skeleton } from "@/ui/Card";
import { RangeTabs } from "./RangeTabs";
import { cssVar, useChart } from "./useChart";

const HEIGHT = 340;

export function CandleChart({ symbol }: { symbol: string }) {
  const t = useTranslations("trade");
  const tc = useTranslations("common");
  const [range, setRange] = useState<Range>("3M");
  const { store } = useFeed();
  const { containerRef, chart } = useChart(HEIGHT);
  const candleRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const volumeRef = useRef<ISeriesApi<"Histogram"> | null>(null);

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["history", symbol, range],
    queryFn: () => api.history(symbol, range),
  });

  useEffect(() => {
    if (!chart) return;
    const up = cssVar("--up-solid");
    const down = cssVar("--down-solid");
    candleRef.current = chart.addSeries(CandlestickSeries, {
      upColor: up,
      downColor: down,
      borderUpColor: up,
      borderDownColor: down,
      wickUpColor: up,
      wickDownColor: down,
    });
    volumeRef.current = chart.addSeries(HistogramSeries, {
      priceFormat: { type: "volume" },
      priceScaleId: "volume",
      color: cssVar("--border-strong"),
      lastValueVisible: false,
      priceLineVisible: false,
    });
    // Leave the bottom of the pane to the volume bars so candles never sit on top of them.
    chart.priceScale("right").applyOptions({ scaleMargins: { top: 0.08, bottom: 0.24 } });
    chart.priceScale("volume").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    return () => {
      candleRef.current = volumeRef.current = null;
    };
  }, [chart]);

  useEffect(() => {
    const candles = candleRef.current;
    const volume = volumeRef.current;
    if (!chart || !candles || !volume || !data) return;
    const reference = data.candles.at(-1)?.close ?? 1;
    candles.applyOptions({
      priceFormat: { type: "price", precision: priceDecimals(reference), minMove: tickSize(reference) },
    });
    candles.setData(data.candles);
    volume.setData(data.candles.map((c) => ({ time: c.time, value: c.volume })));

    // Today's bar is built from the live feed and updated as prices tick.
    const paint = () => {
      const q = store.getQuote(symbol);
      if (!q) return;
      candles.update({ time: data.today, open: q.open, high: q.high, low: q.low, close: q.last });
      volume.update({ time: data.today, value: q.volume });
    };
    paint();
    chart.timeScale().fitContent();
    return store.subscribeQuote(symbol, paint);
  }, [chart, data, store, symbol]);

  const first = data?.candles[0];
  const last = data?.candles.at(-1);
  const summary =
    first && last
      ? t("chartSummary", {
          symbol,
          range,
          close: formatPrice(last.close),
          change: formatPercent(last.close / first.open - 1),
        })
      : t("chartLoading", { symbol });

  return (
    <div>
      <div className="flex items-center justify-between gap-3 px-4 pt-3">
        <p className="text-xs text-muted">{t("dailyCandles")}</p>
        <RangeTabs value={range} onChange={setRange} />
      </div>
      <div className="relative px-2 pb-2" style={{ height: HEIGHT + 8 }}>
        {/* Charts keep a left-to-right time axis in both languages. */}
        <div ref={containerRef} dir="ltr" role="img" aria-label={summary} className="size-full" />
        {isPending && (
          <div className="absolute inset-3">
            <Skeleton className="size-full" />
          </div>
        )}
        {isError && (
          <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface/90">
            <p className="text-sm text-muted">{tc("loadFailed")}</p>
            <Button size="sm" onClick={() => refetch()}>
              {tc("retry")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
