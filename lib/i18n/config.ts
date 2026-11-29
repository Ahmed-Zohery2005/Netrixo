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

export function matchLocale(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage) return defaultLocale;
  const parts = acceptLanguage
    .split(",")
    .map((p) => {
      const [tag, q] = p.trim().split(";q=");
      return { tag: tag.toLowerCase(), q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { tag } of parts) {
    const base = tag.split("-")[0];
    if (isLocale(base)) return base;
  }
  return defaultLocale;
}
