import { forwardRef } from "react";
import { cn } from "./cn";
import { Tip } from "./Tip";

type Variant = "primary" | "secondary" | "ghost" | "buy" | "sell" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex select-none items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap " +
  "transition-[background-color,border-color,color,box-shadow,transform] duration-150 " +
  "active:translate-y-px disabled:pointer-events-none disabled:opacity-45 cursor-pointer";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-accent-fg hover:bg-accent-hover shadow-card",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-surface-2 hover:border-muted",
  ghost: "text-muted hover:bg-surface-2 hover:text-ink",
  buy: "bg-up-solid text-white hover:brightness-110 shadow-card",
  sell: "bg-down-solid text-white hover:brightness-110 shadow-card",
  danger: "border border-line-strong bg-surface text-down hover:bg-down-soft hover:border-down",
};

// Heights respect the 24px minimum target; lg is the 44px used for trade actions.
const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-9 px-3.5 text-sm",
  lg: "h-11 px-5 text-[15px]",
};

/** For links that should look like buttons, without nesting a button inside a link. */
export function buttonClass(variant: Variant = "secondary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", className, type = "button", ...props },
  ref,
) {
  return <button ref={ref} type={type} className={cn(base, variants[variant], sizes[size], className)} {...props} />;
});

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Required: icon-only buttons need a name for screen readers and a tooltip for everyone else. */
  label: string;
  active?: boolean;
  size?: "sm" | "md";
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, active, size = "md", className, type = "button", children, ...props },
  ref,
) {
  return (
    <Tip label={label}>
      <button
        ref={ref}
        type={type}
        aria-label={label}
        className={cn(
          "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors duration-150",
          "hover:bg-surface-2 hover:text-ink active:translate-y-px disabled:pointer-events-none disabled:opacity-45",
          size === "md" ? "size-9" : "size-8",
          active && "bg-accent-soft text-accent hover:bg-accent-soft hover:text-accent",
          className,
        )}
        {...props}
      >
        {children}
      </button>
    </Tip>
  );
});
