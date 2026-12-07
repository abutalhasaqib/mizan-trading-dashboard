export const RANGES = ["1M", "3M", "6M", "1Y"] as const;
export type Range = (typeof RANGES)[number];

/** Trading days per range. */
export const RANGE_DAYS: Record<Range, number> = { "1M": 22, "3M": 66, "6M": 130, "1Y": 255 };

export function parseRange(value: string | null): Range {
  return RANGES.includes(value as Range) ? (value as Range) : "3M";
}
