"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { useCallback } from "react";
import { setCookie } from "@/app/providers";
import { LOCALE_COOKIE } from "@/i18n/config";
import { api } from "@/lib/api";

export function useShellActions() {
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();

  const switchLocale = useCallback(() => {
    setCookie(LOCALE_COOKIE, locale === "ar" ? "en" : "ar");
    // The server re-renders with the new language and text direction; client state is kept.
    router.refresh();
  }, [locale, router]);

  const signOut = useCallback(async () => {
    try {
      await api.signOut();
    } finally {
      queryClient.clear();
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full reload is wanted when the session changes
      window.location.assign("/login");
    }
  }, [queryClient]);

  return { switchLocale, signOut };
}
