import { cn } from "@/ui/cn";

/** Mizan means "balance": the mark is a pair of candles hanging from a beam. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8 shrink-0", className)}>
      <rect width="32" height="32" rx="9" fill="var(--accent)" />
      <path d="M7 11.5h18M16 7v4.5" stroke="var(--accent-fg)" strokeWidth="2" strokeLinecap="round" />
      <rect x="8" y="14.5" width="5" height="9" rx="1.5" fill="var(--accent-fg)" />
      <rect x="19" y="14.5" width="5" height="6" rx="1.5" fill="var(--accent-fg)" opacity="0.7" />
    </svg>
  );
}

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className={cn("text-[17px] font-semibold tracking-tight text-ink", compact && "sr-only")}>Mizan</span>
    </span>
  );
}
