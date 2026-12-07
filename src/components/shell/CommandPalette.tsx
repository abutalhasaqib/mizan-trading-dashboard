"use client";

import { Command } from "cmdk";
import { Languages, LogOut, Moon, Search, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect } from "react";
import { useTheme } from "@/app/providers";
import { SYMBOLS } from "@/lib/symbols";
import { NAV } from "./nav";
import { usePalette } from "./PaletteContext";
import { useShellActions } from "./useShellActions";

const itemClass =
  "flex h-10 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm text-ink data-[selected=true]:bg-accent-soft data-[selected=true]:text-accent";
const groupClass =
  "[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted [&_[cmdk-group-heading]]:uppercase";

/** Ctrl/Cmd+K: jump to any screen or symbol without leaving the keyboard. */
export function CommandPalette() {
  const t = useTranslations("palette");
  const tn = useTranslations("nav");
  const locale = useLocale();
  const router = useRouter();
  const { open, setOpen } = usePalette();
  const { theme, toggle } = useTheme();
  const { switchLocale, signOut } = useShellActions();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  const run = (action: () => void) => () => {
    setOpen(false);
    action();
  };

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label={t("label")}
      // Plain substring matching. Fuzzy matching ranked "Orders" above "Ooredoo",
      // and in a trading app a near-miss on a ticker is worse than no result.
      filter={(value, search) => {
        const v = value.toLowerCase();
        const q = search.trim().toLowerCase();
        return v.startsWith(q) ? 2 : v.includes(q) ? 1 : 0;
      }}
      overlayClassName="anim-fade fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px]"
      contentClassName="anim-pop fixed inset-x-3 top-[12vh] z-50 mx-auto max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-pop"
    >
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search aria-hidden className="size-4 shrink-0 text-muted" />
        <Command.Input
          placeholder={t("placeholder")}
          className="h-13 w-full bg-transparent text-[15px] text-ink placeholder:text-muted focus:outline-none"
        />
        <kbd className="num rounded border border-line bg-surface-2 px-1.5 py-0.5 text-[11px] text-muted">Esc</kbd>
      </div>
      <Command.List className="thin-scroll max-h-[min(60vh,26rem)] overflow-y-auto p-2">
        <Command.Empty className="px-3 py-8 text-center text-sm text-muted">{t("empty")}</Command.Empty>
        <Command.Group heading={t("screens")} className={groupClass}>
          {NAV.map((item) => (
            <Command.Item key={item.key} value={`${item.key} ${tn(item.key)}`} onSelect={run(() => router.push(item.href))} className={itemClass}>
              <item.icon aria-hidden className="size-4" />
              {tn(item.key)}
            </Command.Item>
          ))}
        </Command.Group>
        <Command.Group heading={t("symbols")} className={groupClass}>
          {SYMBOLS.map((s) => (
            <Command.Item
              key={s.symbol}
              value={`${s.symbol} ${s.name} ${s.nameAr}`}
              onSelect={run(() => router.push(`/trade/${s.symbol}`))}
              className={itemClass}
            >
              <span className="w-14 font-semibold">{s.symbol}</span>
              <span className="truncate text-muted">{locale === "ar" ? s.nameAr : s.name}</span>
            </Command.Item>
          ))}
        </Command.Group>
        <Command.Group heading={t("actions")} className={groupClass}>
          <Command.Item value="theme dark light mode" onSelect={run(toggle)} className={itemClass}>
            {theme === "dark" ? <Sun aria-hidden className="size-4" /> : <Moon aria-hidden className="size-4" />}
            {theme === "dark" ? t("lightTheme") : t("darkTheme")}
          </Command.Item>
          <Command.Item value="language arabic english عربي" onSelect={run(switchLocale)} className={itemClass}>
            <Languages aria-hidden className="size-4" />
            {t("switchLanguage")}
          </Command.Item>
          <Command.Item value="sign out logout" onSelect={run(signOut)} className={itemClass}>
            <LogOut aria-hidden className="size-4 rtl:-scale-x-100" />
            {t("signOut")}
          </Command.Item>
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}
