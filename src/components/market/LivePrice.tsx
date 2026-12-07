"use client";

import { useEffect, useRef } from "react";
import { useQuote } from "@/feed/FeedProvider";
import { formatPrice } from "@/lib/format";
import { Change } from "@/ui/Change";
import { cn } from "@/ui/cn";

/** Last price for a symbol; flashes green or red for a moment when it moves. */
export function LivePrice({ symbol, className }: { symbol: string; className?: string }) {
  const quote = useQuote(symbol);
  const ref = useRef<HTMLSpanElement>(null);
  const previous = useRef(quote?.last);

  useEffect(() => {
    const el = ref.current;
    const last = quote?.last;
    if (!el || last === undefined || previous.current === undefined || last === previous.current) {
      previous.current = last;
      return;
    }
    const cls = last > previous.current ? "flash-up" : "flash-down";
    previous.current = last;
    // Restart the animation even when the direction repeats.
    el.classList.remove("flash-up", "flash-down");
    void el.offsetWidth;
    el.classList.add(cls);
  }, [quote?.last]);

  return (
    <span ref={ref} className={cn("num -mx-1 rounded px-1", className)}>
      {quote ? formatPrice(quote.last, quote.prevClose) : "—"}
    </span>
  );
}

export function LiveChange({
  symbol,
  pill,
  showValue = false,
  className,
}: {
  symbol: string;
  pill?: boolean;
  showValue?: boolean;
  className?: string;
}) {
  const quote = useQuote(symbol);
  if (!quote) return null;
  const change = quote.last - quote.prevClose;
  return (
    <Change
      value={change}
      percent={change / quote.prevClose}
      decimals={quote.prevClose < 10 ? 3 : 2}
      pill={pill}
      showValue={showValue}
      className={className}
    />
  );
}
