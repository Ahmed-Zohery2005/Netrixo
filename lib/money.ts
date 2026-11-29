import type { Locale } from "@/lib/i18n/config";
import { localeMeta } from "@/lib/i18n/config";

export function formatPrice(amount: number, locale: Locale) {
  if (locale === "ar") {
    return `${new Intl.NumberFormat("ar-EG-u-nu-latn").format(amount)} ج.م`;
  }
  return new Intl.NumberFormat(localeMeta[locale].intl, {
    style: "currency",
    currency: "EGP",
    currencyDisplay: "code",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: Date | string, locale: Locale, withTime = false) {
  const d = typeof date === "string" ? new Date(date) : date;
  const tag = locale === "ar" ? "ar-EG-u-nu-latn" : localeMeta[locale].intl;
  return new Intl.DateTimeFormat(tag, {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(d);
}
