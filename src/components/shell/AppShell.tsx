"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { MarketEffects } from "@/components/market/MarketEffects";
import { FeedProvider } from "@/feed/FeedProvider";
import { AuthorCredit } from "./AuthorCredit";
import { CommandPalette } from "./CommandPalette";
import { PaletteContext } from "./PaletteContext";
import { BottomNav, Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { WatchlistPanel } from "./Watchlist";

export function AppShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("shell");
  const [open, setOpen] = useState(false);
  const palette = useMemo(() => ({ open, setOpen }), [open]);

  return (
    <FeedProvider>
      <PaletteContext.Provider value={palette}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-accent-fg"
        >
          {t("skip")}
        </a>
        <div className="flex min-h-dvh">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col pb-16 md:pb-0">
            <Topbar />
            <main id="main" tabIndex={-1} className="flex-1 px-3 pt-4 pb-6 focus:outline-none md:px-6 md:pt-6 md:pb-8">
              <div className="mx-auto w-full max-w-[1400px]">{children}</div>
            </main>
            <footer className="flex flex-col gap-2 border-t border-line px-3 py-3 text-xs text-muted md:px-6 lg:flex-row lg:items-center lg:justify-between">
              <AuthorCredit className="shrink-0" />
              <p className="hidden md:block">{t("footer")}</p>
            </footer>
          </div>
          <WatchlistPanel />
        </div>
        <BottomNav />
        <CommandPalette />
        <MarketEffects />
      </PaletteContext.Provider>
    </FeedProvider>
  );
}
