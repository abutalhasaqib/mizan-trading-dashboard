"use client";

import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAppDispatch, useAppSelector } from "@/store";
import { watchToggled } from "@/store/slices";
import { IconButton } from "@/ui/Button";
import { cn } from "@/ui/cn";

export function WatchButton({ symbol, size = "md" }: { symbol: string; size?: "sm" | "md" }) {
  const t = useTranslations("markets");
  const dispatch = useAppDispatch();
  const watched = useAppSelector((s) => s.watchlist.includes(symbol));
  return (
    <IconButton
      size={size}
      label={watched ? t("unwatch", { symbol }) : t("watch", { symbol })}
      aria-pressed={watched}
      onClick={(e) => {
        e.stopPropagation();
        dispatch(watchToggled(symbol));
      }}
    >
      <Star aria-hidden className={cn("size-4 transition-colors", watched && "fill-warn text-warn")} />
    </IconButton>
  );
}
