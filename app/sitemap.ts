import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { liveProduct } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXTAUTH_URL || "http://localhost:3000";
  const [products, categories, stores] = await Promise.all([
    prisma.product.findMany({ where: liveProduct, select: { slug: true, updatedAt: true } }),
    prisma.category.findMany({ select: { slug: true } }),
    prisma.seller.findMany({ where: { status: "APPROVED" }, select: { slug: true, updatedAt: true } }),
  ]);
  const staticPages = ["", "/shop", "/sell", "/about", "/contact", "/help", "/shipping", "/terms", "/privacy", "/credits", "/deliver", "/track"];
  return [
    ...staticPages.map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.6 })),
    ...categories.map((c) => ({ url: `${base}/shop?category=${c.slug}`, changeFrequency: "daily" as const, priority: 0.7 })),
    ...products.map((p) => ({ url: `${base}/product/${p.slug}`, lastModified: p.updatedAt, priority: 0.8 })),
    ...stores.map((s) => ({ url: `${base}/store/${s.slug}`, lastModified: s.updatedAt, priority: 0.5 })),
  ];
}
