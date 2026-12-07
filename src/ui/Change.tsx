import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { direction, formatPercent, formatSigned } from "@/lib/format";
import { cn } from "./cn";

const toneText = { up: "text-up", down: "text-down", flat: "text-muted" };
const toneBg = { up: "bg-up-soft text-up", down: "bg-down-soft text-down", flat: "bg-surface-2 text-muted" };
const icons = { up: ArrowUpRight, down: ArrowDownRight, flat: Minus };

/**
 * A price change. Direction is carried three ways (sign, arrow and colour)
 * so it survives colour blindness and greyscale.
 */
export function Change({
  value,
  percent,
  decimals = 2,
  pill,
  showValue = true,
  className,
}: {
  value: number;
  /** Ratio, e.g. 0.0123 for +1.23%. */
  percent?: number;
  decimals?: number;
  pill?: boolean;
  showValue?: boolean;
  className?: string;
}) {
  const dir = direction(value);
  const Icon = icons[dir];
  return (
    <span
      className={cn(
        "num inline-flex items-center gap-1 font-medium",
        pill ? cn("h-6 rounded-md px-1.5 text-xs", toneBg[dir]) : toneText[dir],
        className,
      )}
    >
      <Icon aria-hidden className="size-3.5 shrink-0" />
      {showValue && <span>{formatSigned(value, decimals)}</span>}
      {percent !== undefined && <span>{showValue ? `(${formatPercent(percent)})` : formatPercent(percent)}</span>}
    </span>
  );
}
