export const LOCALES = ["en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_COOKIE = "mz_locale";
export const THEME_COOKIE = "mz_theme";

export function resolveLocale(value: string | undefined): Locale {
  return value === "ar" ? "ar" : "en";
}

export function directionOf(locale: string): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}
