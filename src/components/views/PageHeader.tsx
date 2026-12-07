import { cn } from "@/ui/cn";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3 md:mb-5">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-ink md:text-2xl">{title}</h1>
        {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  footer,
  icon,
  className,
}: {
  label: string;
  value: React.ReactNode;
  footer?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "group min-w-0 rounded-xl border border-line bg-surface p-4 shadow-card transition-[border-color,transform,box-shadow] duration-200",
        "hover:-translate-y-0.5 hover:border-line-strong hover:shadow-pop",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[13px] font-medium text-muted">{label}</p>
        {icon && (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-muted transition-colors duration-200 group-hover:bg-accent-soft group-hover:text-accent">
            {icon}
          </span>
        )}
      </div>
      <p className="num mt-2 truncate text-xl leading-tight font-semibold text-ink md:text-[22px]">{value}</p>
      {footer && <div className="mt-1.5 flex min-h-6 items-center gap-2 text-xs text-muted">{footer}</div>}
    </div>
  );
}

/** "QAR" set small beside a figure. */
export function Currency() {
  return <span className="ms-1 font-sans text-xs font-medium text-muted">QAR</span>;
}
