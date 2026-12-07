"use client";

import { useTranslations } from "next-intl";
import { RANGES, type Range } from "@/lib/ranges";
import { Segmented } from "@/ui/Segmented";

export function RangeTabs({ value, onChange }: { value: Range; onChange: (range: Range) => void }) {
  const t = useTranslations("common");
  return (
    <Segmented
      size="sm"
      label={t("range")}
      value={value}
      onChange={onChange}
      options={RANGES.map((r) => ({ value: r, label: <span className="num">{r}</span> }))}
    />
  );
}
