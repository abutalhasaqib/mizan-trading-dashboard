"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Direction, Tooltip } from "radix-ui";
import { useLocale } from "next-intl";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Provider as ReduxProvider } from "react-redux";
import { THEME_COOKIE, directionOf } from "@/i18n/config";
import { loadPersisted, makeStore, savePersisted } from "@/store";
import { hydrate } from "@/store/slices";
import { Toaster } from "@/ui/Toast";

type Theme = "light" | "dark";
const ThemeContext = createContext<{ theme: Theme; toggle: () => void }>({ theme: "light", toggle: () => {} });
export const useTheme = () => useContext(ThemeContext);

export function setCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`;
}

export function Providers({ children, initialTheme }: { children: React.ReactNode; initialTheme: Theme }) {
  const locale = useLocale();
  const [store] = useState(makeStore);
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false, retry: 1 } },
      }),
  );
  const [theme, setTheme] = useState<Theme>(initialTheme);

  // Saved data is applied after mount so the server and first client render match.
  useEffect(() => {
    store.dispatch(hydrate(loadPersisted()));
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = store.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(() => savePersisted(store.getState()), 250);
    });
    // Writes are debounced, so flush when the page is being left or hidden.
    const flush = () => savePersisted(store.getState());
    window.addEventListener("pagehide", flush);
    return () => {
      clearTimeout(timer);
      unsubscribe();
      window.removeEventListener("pagehide", flush);
    };
  }, [store]);

  const toggle = useCallback(() => {
    setTheme((current) => {
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      setCookie(THEME_COOKIE, next);
      return next;
    });
  }, []);

  const themeValue = useMemo(() => ({ theme, toggle }), [theme, toggle]);

  return (
    <ReduxProvider store={store}>
      <QueryClientProvider client={queryClient}>
        <ThemeContext.Provider value={themeValue}>
          <Direction.Provider dir={directionOf(locale)}>
            <Tooltip.Provider delayDuration={250} skipDelayDuration={150}>
              {children}
              <Toaster />
            </Tooltip.Provider>
          </Direction.Provider>
        </ThemeContext.Provider>
      </QueryClientProvider>
    </ReduxProvider>
  );
}
