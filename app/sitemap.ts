import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { liveProduct } from "@/lib/queries";
import { groupOpen, openGroups, openProductWhere } from "@/lib/sections";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const s = await getSettings();
  const [products, categories, stores] = await Promise.all([
    prisma.product.findMany({ where: { AND: [liveProduct, openProductWhere(s)] }, select: { slug: true, updatedAt: true } }),
    prisma.category.findMany({ where: { group: { in: openGroups(s) } }, select: { slug: true, group: true } }),
    s.tradersEnabled ? prisma.seller.findMany({ where: { status: "APPROVED" }, select: { slug: true, updatedAt: true } }) : Promise.resolve([]),
  ]);
  const staticPages = [
    "",
    ...(s.servicesEnabled ? ["/services"] : []),
    "/shop",
    "/about", "/contact", "/help", "/shipping", "/terms", "/privacy", "/credits", "/track",
    ...(s.tradersEnabled ? ["/sell", "/deliver"] : []),
  ];
  return [
    ...staticPages.map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.6 })),
    ...categories.filter((c) => groupOpen(s, c.group)).map((c) => ({ url: `${base}/shop?category=${c.slug}`, changeFrequency: "daily" as const, priority: 0.7 })),
    ...products.map((p) => ({ url: `${base}/product/${p.slug}`, lastModified: p.updatedAt, priority: 0.8 })),
    ...stores.map((s) => ({ url: `${base}/store/${s.slug}`, lastModified: s.updatedAt, priority: 0.5 })),
  ];
}
