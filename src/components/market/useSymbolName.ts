"use client";

import { useLocale } from "next-intl";
import { useCallback } from "react";
import { getSymbol } from "@/lib/symbols";

/** Company name in the interface language. */
export function useSymbolName() {
  const locale = useLocale();
  return useCallback(
    (symbol: string) => {
      const meta = getSymbol(symbol);
      if (!meta) return symbol;
      return locale === "ar" ? meta.nameAr : meta.name;
    },
    [locale],
  );
}
