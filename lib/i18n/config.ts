export const locales = ["ar", "en", "fr", "es", "de", "tr"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ar";
export const LOCALE_COOKIE = "NX_LOCALE";

export const localeMeta: Record<Locale, { label: string; dir: "rtl" | "ltr"; intl: string }> = {
  ar: { label: "العربية", dir: "rtl", intl: "ar-EG" },
  en: { label: "English", dir: "ltr", intl: "en-EG" },
  fr: { label: "Français", dir: "ltr", intl: "fr-FR" },
  es: { label: "Español", dir: "ltr", intl: "es-ES" },
  de: { label: "Deutsch", dir: "ltr", intl: "de-DE" },
  tr: { label: "Türkçe", dir: "ltr", intl: "tr-TR" },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}
