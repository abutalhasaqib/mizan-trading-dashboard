"use client";

import { Languages, LogOut, Moon, PanelRight, RotateCcw, Search, Sun, UserRound } from "lucide-react";
import Link from "next/link";
import { DropdownMenu } from "radix-ui";
import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import { useTheme } from "@/app/providers";
import { useAllQuotes } from "@/feed/FeedProvider";
import { formatMoney } from "@/lib/format";
import { useAppDispatch, useAppSelector } from "@/store";
import { resetDemo, watchlistPanelToggled } from "@/store/slices";
import { IconButton } from "@/ui/Button";
import { Change } from "@/ui/Change";
import { toast } from "@/ui/Toast";
import { ConnectionStatus } from "./ConnectionStatus";
import { Logo } from "./Logo";
import { usePalette } from "./PaletteContext";
import { useShellActions } from "./useShellActions";

/** An equal-weighted index of every listed symbol, rebased to 10,000 at the previous close. */
function IndexChip() {
  const t = useTranslations("shell");
  const quotes = useAllQuotes(1000);
  const { value, change } = useMemo(() => {
    const ratio = quotes.reduce((sum, q) => sum + q.last / q.prevClose, 0) / (quotes.length || 1);
    return { value: 10_000 * ratio, change: ratio - 1 };
  }, [quotes]);
  return (
    <div className="hidden items-center gap-2 rounded-lg border border-line bg-surface px-2.5 py-1.5 lg:flex" title={t("indexHelp")}>
      <span className="text-xs font-medium text-muted">{t("index")}</span>
      <span className="num text-[13px] font-semibold text-ink">{formatMoney(value)}</span>
      <Change value={change} percent={change} showValue={false} className="text-xs" />
    </div>
  );
}

const menuItem =
  "flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-[13px] text-ink outline-none data-[highlighted]:bg-surface-2";

export function Topbar() {
  const t = useTranslations("shell");
  const locale = useLocale();
  const dispatch = useAppDispatch();
  const { theme, toggle } = useTheme();
  const { setOpen } = usePalette();
  const { switchLocale, signOut } = useShellActions();
  const watchlistOpen = useAppSelector((s) => s.prefs.watchlistOpen);

  return (
    <header className="sticky top-0 z-20 flex h-15 items-center gap-2 border-b border-line bg-bg/85 px-3 backdrop-blur-md md:px-6">
      <Link href="/" aria-label={t("home")} className="md:hidden">
        <Logo compact />
      </Link>

      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group flex h-9 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg border border-line bg-surface px-3 text-start text-[13px] text-muted transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-card sm:max-w-80"
      >
        <Search aria-hidden className="size-4 shrink-0 transition-colors group-hover:text-ink" />
        <span className="flex-1 truncate">{t("search")}</span>
        <kbd className="num hidden rounded border border-line bg-surface-2 px-1.5 py-0.5 text-[11px] sm:inline">⌘K</kbd>
      </button>

      <div className="ms-auto flex items-center gap-1">
        <IndexChip />
        <ConnectionStatus />
        <IconButton label={locale === "ar" ? "Switch to English" : "التبديل إلى العربية"} onClick={switchLocale} lang={locale === "ar" ? "en" : "ar"}>
          <span aria-hidden className="text-[13px] font-semibold">
            {locale === "ar" ? "EN" : "ع"}
          </span>
        </IconButton>
        <IconButton label={theme === "dark" ? t("lightTheme") : t("darkTheme")} onClick={toggle}>
          {theme === "dark" ? <Sun aria-hidden className="size-4" /> : <Moon aria-hidden className="size-4" />}
        </IconButton>
        <span className="hidden 2xl:inline-flex">
          <IconButton
            label={watchlistOpen ? t("hideWatchlist") : t("showWatchlist")}
            aria-pressed={watchlistOpen}
            active={watchlistOpen}
            onClick={() => dispatch(watchlistPanelToggled())}
          >
            <PanelRight aria-hidden className="size-4 rtl:-scale-x-100" />
          </IconButton>
        </span>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger
            aria-label={t("account")}
            className="ms-1 inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-accent-soft text-accent transition-shadow duration-150 hover:ring-3 hover:ring-accent/20 data-[state=open]:ring-3 data-[state=open]:ring-accent/25"
          >
            <UserRound aria-hidden className="size-4" />
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={8}
              className="anim-pop z-50 w-60 rounded-xl border border-line bg-surface p-1.5 shadow-pop"
            >
              <div className="px-2.5 py-2">
                <p className="text-sm font-semibold text-ink">{t("guestName")}</p>
                <p className="text-xs text-muted">{t("guestAccount")}</p>
              </div>
              <DropdownMenu.Separator className="my-1 h-px bg-line" />
              <DropdownMenu.Item className={menuItem} onSelect={switchLocale}>
                <Languages aria-hidden className="size-4 text-muted" />
                {locale === "ar" ? "English" : "العربية"}
              </DropdownMenu.Item>
              <DropdownMenu.Item
                className={menuItem}
                onSelect={() => {
                  dispatch(resetDemo());
                  toast({ tone: "info", title: t("resetDone") });
                }}
              >
                <RotateCcw aria-hidden className="size-4 text-muted" />
                {t("reset")}
              </DropdownMenu.Item>
              <DropdownMenu.Item className={menuItem} onSelect={signOut}>
                <LogOut aria-hidden className="size-4 text-muted rtl:-scale-x-100" />
                {t("signOut")}
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </header>
  );
}
