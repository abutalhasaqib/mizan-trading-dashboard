"use client";

import { createChart, CrosshairMode, type IChartApi } from "lightweight-charts";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/app/providers";

export function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** Creates a chart that follows the theme and the size of its container. */
export function useChart(height: number) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [chart, setChart] = useState<IChartApi | null>(null);
  const { theme } = useTheme();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const instance = createChart(el, {
      height,
      autoSize: true,
      layout: {
        background: { color: "transparent" },
        textColor: cssVar("--muted"),
        fontFamily: getComputedStyle(document.body).fontFamily,
        fontSize: 11,
        attributionLogo: true,
      },
      grid: {
        vertLines: { color: "transparent" },
        horzLines: { color: cssVar("--border") },
      },
      rightPriceScale: { borderColor: cssVar("--border") },
      timeScale: { borderColor: cssVar("--border"), fixLeftEdge: true, fixRightEdge: true },
      crosshair: { mode: CrosshairMode.Normal },
      handleScale: { mouseWheel: false },
    });
    setChart(instance);
    // Keep the whole series in view when the container changes width.
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      instance.timeScale().fitContent();
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      instance.remove();
      setChart(null);
    };
    // The chart is rebuilt when the theme changes so every colour is re-read.
  }, [height, theme]);

  return { containerRef, chart, theme };
}

/** The chart library parses colours itself, so give it rgba rather than CSS functions. */
export function hexAlpha(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
