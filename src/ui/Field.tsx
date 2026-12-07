"use client";

import { CircleAlert } from "lucide-react";
import { forwardRef, useId } from "react";
import { cn } from "./cn";

interface FieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "prefix"> {
  label: string;
  hint?: React.ReactNode;
  error?: string;
  /** Shown inside the field at the end, for example a currency code. */
  suffix?: React.ReactNode;
  numeric?: boolean;
}

export const inputClass =
  "h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink transition-[border-color,box-shadow] duration-150 " +
  "placeholder:text-muted/70 hover:border-muted focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/20 " +
  "aria-invalid:border-down aria-invalid:focus:ring-down/20";

/** Labelled input with the error wired to the field for screen readers. */
export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { label, hint, error, suffix, numeric, className, id, ...props },
  ref,
) {
  const auto = useId();
  const fieldId = id ?? auto;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={fieldId} className="text-[13px] font-medium text-ink">
          {label}
        </label>
        {hint && (
          <span id={hintId} className="text-xs text-muted">
            {hint}
          </span>
        )}
      </div>
      <div className="relative">
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={cn(error && errorId, hint && hintId) || undefined}
          className={cn(inputClass, numeric && "num", suffix && (numeric ? "pr-14" : "pe-14"))}
          dir={numeric ? "ltr" : undefined}
          {...props}
        />
        {suffix && (
          <span
            className={cn(
              "pointer-events-none absolute inset-y-0 flex items-center text-xs font-medium text-muted",
              // Numeric fields are typed left to right in both languages, so the unit stays on the right.
              numeric ? "right-3" : "end-3",
            )}
          >
            {suffix}
          </span>
        )}
      </div>
      {/* Always in the DOM so the message is announced when it appears. */}
      <p id={errorId} role="alert" className={cn("flex items-start gap-1.5 text-xs text-down", !error && "hidden")}>
        <CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" />
        <span>{error}</span>
      </p>
    </div>
  );
});
