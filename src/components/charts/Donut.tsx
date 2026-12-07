"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/format";
import { cn } from "@/ui/cn";

export interface Slice {
  key: string;
  label: string;
  value: number;
  color: string;
}

const R = 42;
const CIRC = 2 * Math.PI * R;

/** Allocation ring with a legend. Hovering or focusing a row highlights its slice, and vice versa. */
export function Donut({ slices, centerLabel, ariaLabel }: { slices: Slice[]; centerLabel: string; ariaLabel: string }) {
  const [active, setActive] = useState<string | null>(null);
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const current = slices.find((s) => s.key === active);
  // Where each slice starts along the ring.
  const starts = slices.map((_, i) => slices.slice(0, i).reduce((sum, x) => sum + (x.value / total) * CIRC, 0));

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative size-40 shrink-0">
        <svg viewBox="0 0 100 100" role="img" aria-label={ariaLabel} className="size-full -rotate-90">
          <circle cx="50" cy="50" r={R} fill="none" stroke="var(--surface-2)" strokeWidth="11" />
          {slices.map((slice, i) => {
            const length = (slice.value / total) * CIRC;
            const dash = `${Math.max(0, length - 1.2)} ${CIRC}`;
            return (
              <circle
                key={slice.key}
                cx="50"
                cy="50"
                r={R}
                fill="none"
                stroke={slice.color}
                strokeWidth={active === slice.key ? 14 : 11}
                strokeDasharray={dash}
                strokeDashoffset={-starts[i]}
                opacity={active && active !== slice.key ? 0.3 : 1}
                className="cursor-pointer transition-[stroke-width,opacity] duration-150"
                onMouseEnter={() => setActive(slice.key)}
                onMouseLeave={() => setActive(null)}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="max-w-24 truncate text-[11px] text-muted">{current ? current.label : centerLabel}</span>
          <span className="num text-base font-semibold text-ink">
            {current ? `${((current.value / total) * 100).toFixed(1)}%` : formatMoney(total, 0)}
          </span>
        </div>
      </div>
      <ul className="grid w-full min-w-0 grid-cols-1 gap-x-2 gap-y-0.5 sm:grid-cols-2 xl:grid-cols-1">
        {slices.map((slice) => (
          <li
            key={slice.key}
            tabIndex={0}
            onMouseEnter={() => setActive(slice.key)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(slice.key)}
            onBlur={() => setActive(null)}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-[13px] transition-colors duration-150",
              active === slice.key && "bg-surface-2",
            )}
          >
            <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: slice.color }} />
            <span className="min-w-0 flex-1 truncate text-ink">{slice.label}</span>
            <span className="num text-muted">{((slice.value / total) * 100).toFixed(1)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
