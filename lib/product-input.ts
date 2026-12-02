import { z } from "zod";
import { isStoredImageUrl } from "@/lib/uploads";

const imageUrl = z.string().trim().max(190).refine(isStoredImageUrl, "invalid image");

export const productInput = z.object({
  title: z.string().trim().min(3).max(180),
  titleEn: z.string().trim().max(180).optional(),
  description: z.string().trim().min(10).max(8000),
  descriptionEn: z.string().trim().max(8000).optional(),
  price: z.coerce.number().int().min(1).max(10_000_000),
  compareAtPrice: z.coerce.number().int().min(0).max(10_000_000).optional(),
  stock: z.coerce.number().int().min(0).max(1_000_000),
  categoryId: z.string().min(1),
  brand: z.string().trim().max(80).optional(),
  sku: z.string().trim().max(60).optional(),
  tags: z.string().trim().max(190).optional(),
  images: z.array(imageUrl).min(1).max(6),
  specs: z.array(z.object({ key: z.string().trim().min(1).max(60), keyEn: z.string().trim().max(60).optional(), value: z.string().trim().min(1).max(160) })).max(30),
  condition: z.enum(["NEW", "USED"]).default("NEW"),
  conditionNote: z.string().trim().max(500).optional(),
}).refine((d) => d.condition === "NEW" || (d.conditionNote?.length ?? 0) >= 10, { path: ["conditionNote"], message: "condition note required" });

export type ProductInput = z.infer<typeof productInput>;

/** Parses a JSON field, refusing oversized payloads before any validation runs. */
function json<T>(raw: FormDataEntryValue | null, fallback: T, maxLength = 20_000, maxItems = 60): T {
  if (!raw) return fallback;
  const text = String(raw);
  if (text.length > maxLength) return fallback;
  try {
    const value = JSON.parse(text);
    if (Array.isArray(value) && value.length > maxItems) return fallback;
    return value as T;
  } catch {
    return fallback;
  }
}

export function parseProductForm(formData: FormData) {
  const opt = (k: string) => {
    const v = formData.get(k);
    return v === null || String(v).trim() === "" ? undefined : String(v);
  };
  return productInput.safeParse({
    title: formData.get("title"),
    titleEn: opt("titleEn"),
    description: formData.get("description"),
    descriptionEn: opt("descriptionEn"),
    price: formData.get("price"),
    compareAtPrice: opt("compareAtPrice"),
    stock: formData.get("stock"),
    categoryId: formData.get("categoryId"),
    brand: opt("brand"),
    sku: opt("sku"),
    tags: opt("tags"),
    images: json<string[]>(formData.get("images"), []),
    specs: json<{ key: string; value: string }[]>(formData.get("specs"), []).filter((s) => s.key?.trim() && s.value?.trim()),
    condition: formData.get("condition") === "USED" ? "USED" : "NEW",
    conditionNote: opt("conditionNote"),
  });
}

export function productData(d: ProductInput) {
  const [mainImage, ...rest] = d.images;
  return {
    title: d.title,
    description: d.description,
    translations: d.titleEn || d.descriptionEn ? { en: { title: d.titleEn ?? "", description: d.descriptionEn ?? "" } } : undefined,
    price: d.price,
    // A used piece is not "discounted" from its own earlier price, so it never shows a struck-through price.
    compareAtPrice: d.condition === "NEW" && d.compareAtPrice && d.compareAtPrice > d.price ? d.compareAtPrice : null,
    stock: d.stock,
    categoryId: d.categoryId,
    brand: d.brand ?? null,
    sku: d.sku ?? null,
    tags: d.tags ?? null,
    mainImage,
    images: rest,
    specs: d.specs,
    condition: d.condition,
    conditionNote: d.condition === "USED" ? d.conditionNote ?? null : null,
  };
}
