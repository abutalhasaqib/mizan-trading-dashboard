"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/ui/Button";

/** Catches rendering errors in a screen so the shell and navigation survive. */
export default function ScreenError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("common");
  return (
    <div role="alert" className="flex min-h-[60dvh] flex-col items-center justify-center gap-3 text-center">
      <h1 className="text-xl font-semibold text-ink">{t("errorTitle")}</h1>
      <p className="max-w-sm text-sm text-muted">{t("errorBody")}</p>
      <Button variant="primary" onClick={reset} className="mt-2">
        {t("retry")}
      </Button>
    </div>
  );
}
