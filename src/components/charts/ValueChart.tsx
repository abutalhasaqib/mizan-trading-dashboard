"use client";

import { AreaSeries, type ISeriesApi } from "lightweight-charts";
import { useEffect, useRef } from "react";
import { Skeleton } from "@/ui/Card";
import { cssVar, hexAlpha, useChart } from "./useChart";

/** Area chart of a value over time, with today's point supplied live. */
export function ValueChart({
  points,
  today,
  liveValue,
  height = 240,
  ariaLabel,
  loading,
}: {
  points: { time: string; value: number }[] | undefined;
  today: string | undefined;
  liveValue: number;
  height?: number;
  ariaLabel: string;
  loading?: boolean;
}) {
  const { containerRef, chart } = useChart(height);
  const seriesRef = useRef<ISeriesApi<"Area"> | null>(null);

  useEffect(() => {
    if (!chart) return;
    const accent = cssVar("--accent");
    seriesRef.current = chart.addSeries(AreaSeries, {
      lineColor: accent,
      lineWidth: 2,
      topColor: hexAlpha(accent, 0.22),
      bottomColor: hexAlpha(accent, 0),
      priceFormat: { type: "price", precision: 0, minMove: 1 },
    });
    return () => {
      seriesRef.current = null;
    };
  }, [chart]);

  useEffect(() => {
    if (!chart || !seriesRef.current || !points) return;
    seriesRef.current.setData(points);
    chart.timeScale().fitContent();
  }, [chart, points]);

  useEffect(() => {
    if (!seriesRef.current || !points || !today) return;
    seriesRef.current.update({ time: today, value: liveValue });
  }, [chart, points, today, liveValue]);

  return (
    // At least `height` tall, and taller when the parent gives it room to grow.
    <div className="relative flex-1" style={{ minHeight: height }}>
      <div ref={containerRef} dir="ltr" role="img" aria-label={ariaLabel} className="absolute inset-0" />
      {loading && (
        <div className="absolute inset-1">
          <Skeleton className="size-full" />
        </div>
      )}
    </div>
  );
}
