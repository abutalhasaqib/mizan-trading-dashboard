import { priceDecimals } from "./symbols";

// Western digits in both locales: the convention on Gulf trading screens,
// and it keeps prices comparable when the interface language changes.
const NUM_LOCALE = "en-US";

const fixed = new Map<number, Intl.NumberFormat>();
function fixedFormatter(decimals: number) {
  let f = fixed.get(decimals);
  if (!f) {
    f = new Intl.NumberFormat(NUM_LOCALE, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    fixed.set(decimals, f);
  }
  return f;
}

const compact = new Intl.NumberFormat(NUM_LOCALE, {
  notation: "compact",
  maximumFractionDigits: 2,
});

export function formatPrice(price: number, reference = price): string {
  return fixedFormatter(priceDecimals(reference)).format(price);
}

export function formatMoney(value: number, decimals = 2): string {
  return fixedFormatter(decimals).format(value);
}

export function formatInt(value: number): string {
  return fixedFormatter(0).format(value);
}

export function formatCompact(value: number): string {
  return compact.format(value);
}

/** Signed, so direction never depends on colour alone. Uses a true minus sign. */
export function formatSigned(value: number, decimals = 2): string {
  const body = fixedFormatter(decimals).format(Math.abs(value));
  if (value > 0) return `+${body}`;
  if (value < 0) return `−${body}`;
  return body;
}

export function formatPercent(ratio: number): string {
  return `${formatSigned(ratio * 100, 2)}%`;
}

export function direction(value: number): "up" | "down" | "flat" {
  if (value > 0) return "up";
  if (value < 0) return "down";
  return "flat";
}

export function formatTime(ts: number, locale: string): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-QA-u-nu-latn" : "en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(ts);
}

export function formatDateTime(ts: number, locale: string): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-QA-u-nu-latn" : "en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(ts);
}
