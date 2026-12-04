import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import type { CategoryGroup } from "@/lib/generated/prisma/enums";
import { categoryName, specValue, productText } from "@/lib/catalog";
import type { Locale } from "@/lib/i18n/config";

export const cardSelect = {
  id: true,
  slug: true,
  title: true,
  translations: true,
  price: true,
  compareAtPrice: true,
  mainImage: true,
  stock: true,
  sku: true,
  specs: true,
  condition: true,
  rating: true,
  ratingCount: true,
  seller: { select: { storeName: true } },
  category: { select: { name: true, names: true, slug: true, group: true } },
} satisfies Prisma.ProductSelect;

export type CardProduct = {
  id: string;
  slug: string;
  title: string;
  price: number;
  compareAtPrice: number | null;
  image: string;
  stock: number;
  sku: string | null;
  /** Two key spec values, e.g. ["ATmega328P", "5V"]. */
  spec: string[];
  /** A used piece, sold as tested. */
  used: boolean;
  rating: number;
  ratingCount: number;
  store: string | null;
  category: string;
  group: CategoryGroup;
};

type CardRow = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

export function toCard(p: CardRow, locale: Locale): CardProduct {
  return {
    id: p.id,
    slug: p.slug,
    title: productText(p, locale).title,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    image: p.mainImage,
    stock: p.stock,
    sku: p.sku,
    spec: specLine(p.specs, locale),
    used: p.condition === "USED",
    rating: p.rating,
    ratingCount: p.ratingCount,
    store: p.seller?.storeName ?? null,
    category: categoryName(p.category, locale),
    group: p.category.group,
  };
}

function specLine(specs: unknown, locale: Locale): string[] {
  if (!Array.isArray(specs)) return [];
  return specs
    .slice(0, 2)
    .map((s) => (s && typeof s === "object" && "value" in s ? String((s as { value: unknown }).value) : ""))
    .map((v) => specValue(v, locale))
    .filter(Boolean);
}

export const liveProduct = {
  status: "APPROVED",
  OR: [{ sellerId: null }, { seller: { status: "APPROVED" } }],
} satisfies Prisma.ProductWhereInput;

export const getCategories = cache(async () => {
  return prisma.category.findMany({ orderBy: [{ group: "asc" }, { sortOrder: "asc" }, { name: "asc" }] });
});

export async function getCards(
  locale: Locale,
  where: Prisma.ProductWhereInput,
  orderBy: Prisma.ProductOrderByWithRelationInput | Prisma.ProductOrderByWithRelationInput[],
  take: number
) {
  const rows = await prisma.product.findMany({
    where: { AND: [liveProduct, where] },
    orderBy,
    take,
    select: cardSelect,
  });
  return rows.map((r) => toCard(r, locale));
}

export function groupWhere(group: CategoryGroup): Prisma.ProductWhereInput {
  return { category: { group } };
}
