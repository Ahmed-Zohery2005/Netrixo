import type { Locale } from "@/lib/i18n/config";

type Translations = Partial<Record<Locale, { title?: string; description?: string }>>;
type Names = Partial<Record<Locale, string>>;

function asObject<T>(value: unknown): T | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as T;
}

export function productText(
  p: { title: string; description?: string; translations?: unknown },
  locale: Locale
) {
  const tr = asObject<Translations>(p.translations) ?? {};
  const pick = locale === "ar" ? null : tr[locale] ?? tr.en ?? null;
  return {
    title: pick?.title || p.title,
    description: pick?.description || p.description || "",
  };
}

export function categoryName(c: { name: string; names?: unknown }, locale: Locale) {
  const names = asObject<Names>(c.names) ?? {};
  if (locale === "ar") return c.name;
  return names[locale] || names.en || c.name;
}

export function productImages(p: { mainImage: string; images?: unknown }) {
  const list = Array.isArray(p.images) ? (p.images as unknown[]).filter((x): x is string => typeof x === "string") : [];
  return [p.mainImage, ...list.filter((x) => x !== p.mainImage)];
}

export function productSpecs(p: { specs?: unknown }, locale: Locale) {
  if (!Array.isArray(p.specs)) return [] as { key: string; value: string }[];
  return (p.specs as unknown[])
    .map((s) => asObject<{ key?: string; keyEn?: string; value?: string }>(s))
    .filter((s): s is { key: string; keyEn?: string; value: string } => !!s && !!s.key && !!s.value)
    .map((s) => ({ key: locale === "ar" ? s.key : s.keyEn || s.key, value: s.value }));
}
