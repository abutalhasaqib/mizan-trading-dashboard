"use client";

import { useId, useRef } from "react";
import { cn } from "./cn";

interface Option<T extends string> {
  value: T;
  label: React.ReactNode;
  /** Colour used when this option is selected. */
  tone?: "neutral" | "up" | "down";
}

/**
 * A radio group drawn as a segmented control. Arrow keys move the selection,
 * as they do for native radio buttons.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  size = "md",
  className,
}: {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(event: React.KeyboardEvent, index: number) {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    let next = -1;
    if (event.key === forward || event.key === "ArrowDown") next = (index + 1) % options.length;
    if (event.key === back || event.key === "ArrowUp") next = (index - 1 + options.length) % options.length;
    if (next < 0) return;
    event.preventDefault();
    onChange(options[next].value);
    refs.current[next]?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("inline-flex gap-0.5 rounded-lg bg-surface-2 p-0.5", className)}
    >
      {options.map((option, i) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={`${id}-${option.value}`}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "flex-1 cursor-pointer rounded-md px-3 font-medium whitespace-nowrap transition-colors duration-150",
              size === "sm" && "h-7 text-xs",
              size === "md" && "h-8 text-[13px]",
              size === "lg" && "h-10 text-sm",
              !selected && "text-muted hover:bg-surface-3 hover:text-ink",
              selected && (option.tone ?? "neutral") === "neutral" && "bg-surface text-ink shadow-card",
              selected && option.tone === "up" && "bg-up-solid text-white shadow-card",
              selected && option.tone === "down" && "bg-down-solid text-white shadow-card",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
