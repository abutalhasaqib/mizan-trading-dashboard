"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { selectOpenOrders, useAppSelector } from "@/store";
import { cn } from "@/ui/cn";
import { Tip } from "@/ui/Tip";
import { Logo } from "./Logo";
import { NAV, isActive } from "./nav";

function useBadges() {
  const openOrders = useAppSelector(selectOpenOrders).length;
  const activeAlerts = useAppSelector((s) => s.alerts.filter((a) => a.status === "active").length);
  return { orders: openOrders, alerts: activeAlerts } as Record<string, number>;
}

/** Icon rail on tablets, full labels on desktop. Hidden on phones, where BottomNav takes over. */
export function Sidebar() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const badges = useBadges();
  return (
    <aside className="sticky top-0 z-30 hidden h-dvh w-16 shrink-0 flex-col border-e border-line bg-surface md:flex lg:w-60">
      <Link href="/" aria-label={t("home")} className="flex h-15 items-center px-4 lg:px-5">
        <span className="lg:hidden">
          <Logo compact />
        </span>
        <span className="hidden lg:block">
          <Logo />
        </span>
      </Link>
      <nav aria-label={t("primary")} className="flex-1 overflow-y-auto px-2.5 py-2 lg:px-3">
        <p className="mb-1.5 hidden px-2.5 text-[11px] font-semibold tracking-wider text-muted uppercase lg:block">
          {t("workspace")}
        </p>
        <ul className="flex flex-col gap-0.5">
          {NAV.map((item) => {
            const active = isActive(item, pathname);
            const count = badges[item.key] ?? 0;
            const link = (
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex h-10 items-center gap-3 rounded-lg px-2.5 text-sm font-medium transition-colors duration-150",
                  "justify-center lg:justify-start",
                  active ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface-2 hover:text-ink",
                )}
              >
                {active && <span aria-hidden className="absolute inset-y-2 -start-2.5 w-1 rounded-e-full bg-accent lg:-start-3" />}
                <item.icon aria-hidden className="size-4.5 shrink-0 transition-transform duration-150 group-hover:scale-110" />
                <span className="sr-only lg:not-sr-only lg:flex-1">{t(item.key)}</span>
                {count > 0 && (
                  <span className="num absolute end-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-fg lg:static lg:h-5 lg:min-w-5">
                    <span className="sr-only">{t("count")}</span>
                    {count}
                  </span>
                )}
              </Link>
            );
            return (
              <li key={item.key}>
                {/* The rail has no visible labels, so each icon gets a tooltip there. */}
                <span className="lg:hidden">
                  <Tip label={t(item.key)} side="right">
                    {link}
                  </Tip>
                </span>
                <span className="hidden lg:block">{link}</span>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="hidden border-t border-line p-4 lg:block">
        <p className="text-xs font-medium text-ink">{t("demoTitle")}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">{t("demoBody")}</p>
      </div>
    </aside>
  );
}

export function BottomNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const badges = useBadges();
  return (
    <nav
      aria-label={t("primary")}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-6">
        {NAV.map((item) => {
          const active = isActive(item, pathname);
          const count = badges[item.key] ?? 0;
          return (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors",
                  active ? "text-accent" : "text-muted active:bg-surface-2",
                )}
              >
                {active && <span aria-hidden className="absolute inset-x-4 top-0 h-0.5 rounded-b-full bg-accent" />}
                <span className="relative">
                  <item.icon aria-hidden className="size-5" />
                  {count > 0 && <span aria-hidden className="absolute -end-1 -top-0.5 size-2 rounded-full bg-accent ring-2 ring-surface" />}
                </span>
                <span className="max-w-full truncate px-0.5">{t(item.key)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
