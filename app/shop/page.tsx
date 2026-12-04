import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LuSlidersHorizontal } from "react-icons/lu";
import CategoryIcon from "@/components/CategoryIcon";
import Pagination from "@/components/Pagination";
import ProductCard from "@/components/product/ProductCard";
import SortSelect from "@/components/shop/SortSelect";
import { categoryName } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { cardSelect, getCategories, liveProduct, toCard } from "@/lib/queries";
import { groupOpen, openProductWhere } from "@/lib/sections";
import { getSettings } from "@/lib/settings";
import ComingSoon from "@/components/ComingSoon";
import { breadcrumbLd, LdJson } from "@/lib/seo";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;
const GROUPS = ["HARDWARE", "STUDY", "STYLE"] as const;
type Group = (typeof GROUPS)[number];
type SP = Promise<Record<string, string | string[] | undefined>>;

function one(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams;
  const { t, locale } = await getDictionary();
  const q = one(sp.q);
  // Search results are not indexed; categories and groups have one canonical URL each.
  if (q) return { title: fmt(t.shop.resultsFor, { q }), robots: { index: false } };
  const slug = one(sp.category);
  if (slug) {
    const c = (await getCategories()).find((x) => x.slug === slug);
    if (c) return { title: categoryName(c, locale), alternates: { canonical: `/shop?category=${c.slug}` } };
  }
  const g = one(sp.group) as Group | undefined;
  if (g && GROUPS.includes(g)) return { title: g === "HARDWARE" ? t.nav.hardware : t.groups[g], alternates: { canonical: `/shop?group=${g}` } };
  return { title: t.shop.title, alternates: { canonical: "/shop" } };
}

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { t, locale } = await getDictionary();
  const settings = await getSettings();
  const categories = (await getCategories()).filter((c) => groupOpen(settings, c.group));

  const q = (one(sp.q) ?? "").trim().slice(0, 100);
  const categorySlug = one(sp.category);
  const category = categories.find((c) => c.slug === categorySlug);
  const groupParam = one(sp.group) as Group | undefined;
  const group: Group | undefined = category?.group ?? (groupParam && GROUPS.includes(groupParam) ? groupParam : undefined);
  const min = Number(one(sp.min)) || undefined;
  const max = Number(one(sp.max)) || undefined;
  const inStock = one(sp.stock) === "1";
  const conditionParam = one(sp.condition);
  const condition = conditionParam === "new" ? "NEW" : conditionParam === "used" ? "USED" : undefined;
  const sort = one(sp.sort) ?? "featured";
  // A closed section's URL shows "coming soon", whether reached by group or by one of its categories.
  const askedGroup = (await getCategories()).find((c) => c.slug === categorySlug)?.group ?? groupParam;
  if (askedGroup && GROUPS.includes(askedGroup as Group) && !groupOpen(settings, askedGroup)) return <ComingSoon />;
  const page = Math.max(1, Number(one(sp.page)) || 1);

  const where: Prisma.ProductWhereInput = { AND: [liveProduct, openProductWhere(settings)] };
  const and = where.AND as Prisma.ProductWhereInput[];
  if (category) and.push({ categoryId: category.id });
  else if (group) and.push({ category: { group } });
  if (q) {
    const words = q.split(/\s+/).filter(Boolean).slice(0, 5);
    for (const w of words) {
      and.push({ OR: [{ title: { contains: w, mode: "insensitive" as const } }, { tags: { contains: w, mode: "insensitive" as const } }, { brand: { contains: w, mode: "insensitive" as const } }, { description: { contains: w, mode: "insensitive" as const } }, { slug: { contains: w.toLowerCase() } }] });
    }
  }
  if (min || max) and.push({ price: { ...(min ? { gte: min } : {}), ...(max ? { lte: max } : {}) } });
  if (inStock) and.push({ stock: { gt: 0 } });
  if (condition) and.push({ condition });

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    sort === "newest" ? [{ createdAt: "desc" }]
    : sort === "priceAsc" ? [{ price: "asc" }]
    : sort === "priceDesc" ? [{ price: "desc" }]
    : sort === "popular" ? [{ soldCount: "desc" }, { featured: "desc" }]
    : sort === "rating" ? [{ rating: "desc" }, { ratingCount: "desc" }]
    : [{ featured: "desc" }, { soldCount: "desc" }, { createdAt: "desc" }];

  const [total, rows] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({ where, orderBy, take: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE, select: cardSelect }),
  ]);
  const cards = rows.map((r) => toCard(r, locale));
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const title = q
    ? fmt(t.shop.resultsFor, { q })
    : category
      ? categoryName(category, locale)
      : group
        ? group === "HARDWARE" ? t.nav.hardware : t.groups[group]
        : t.shop.title;

  const baseParams = () => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) {
      const val = one(v);
      if (val) p.set(k, val);
    }
    return p;
  };
  const hrefFor = (n: number) => {
    const p = baseParams();
    p.set("page", String(n));
    return `/shop?${p.toString()}`;
  };
  const sideCats = group ? categories.filter((c) => c.group === group) : categories;
  const isHardware = group === "HARDWARE";

  const filters = (
    <form action="/shop" className="mt-4 space-y-5">
      {q && <input type="hidden" name="q" value={q} />}
      {sort !== "featured" && <input type="hidden" name="sort" value={sort} />}
      <fieldset>
        <legend className="label">{t.shop.category}</legend>
        <select name="category" aria-label={t.shop.category} defaultValue={category?.slug ?? ""} className="field h-10 text-sm">
          <option value="">{t.common.all}</option>
          {GROUPS.filter((g) => groupOpen(settings, g)).map((g) => (
            <optgroup key={g} label={t.groups[g]}>
              {sideCats.filter((c) => c.group === g).map((c) => (
                <option key={c.id} value={c.slug}>{categoryName(c, locale)}</option>
              ))}
            </optgroup>
          ))}
        </select>
        {!category && group && <input type="hidden" name="group" value={group} />}
      </fieldset>
      <fieldset>
        <legend className="label">{t.shop.price}</legend>
        <div className="flex items-center gap-2">
          <input name="min" type="number" min={0} inputMode="numeric" aria-label={`${t.shop.price}: ${t.shop.min}`} defaultValue={min ?? ""} placeholder={t.shop.min} className="field h-10 text-sm" />
          <span className="text-ink-mute">–</span>
          <input name="max" type="number" min={0} inputMode="numeric" aria-label={`${t.shop.price}: ${t.shop.max}`} defaultValue={max ?? ""} placeholder={t.shop.max} className="field h-10 text-sm" />
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">{t.x.condition.filter}</legend>
        <select name="condition" aria-label={t.x.condition.filter} defaultValue={conditionParam === "new" || conditionParam === "used" ? conditionParam : ""} className="field h-10 text-sm">
          <option value="">{t.x.condition.all}</option>
          <option value="new">{t.x.condition.NEW}</option>
          <option value="used">{t.x.condition.USED}</option>
        </select>
      </fieldset>
      <label className="flex items-center gap-2 text-[15px]">
        <input type="checkbox" name="stock" value="1" defaultChecked={inStock} className="rounded border-line text-brand focus:ring-brand" />
        {t.shop.inStockOnly}
      </label>
      <div className="flex flex-wrap gap-2">
        <button className="btn-dark btn-sm flex-1">{t.shop.apply}</button>
        <Link href="/shop" className="btn-ghost btn-sm">{t.shop.clear}</Link>
      </div>
    </form>
  );

  return (
    <div className="container pt-6">
      <LdJson
        data={breadcrumbLd([
          { name: t.common.home, path: "/" },
          { name: t.shop.title, path: "/shop" },
          ...(group ? [{ name: group === "HARDWARE" ? t.nav.hardware : t.groups[group], path: `/shop?group=${group}` }] : []),
          ...(category ? [{ name: categoryName(category, locale), path: `/shop?category=${category.slug}` }] : []),
        ])}
      />
      <nav className="text-sm text-ink-mute mb-3" aria-label={t.x.soon.crumbs}>
        <Link href="/" className="hover:text-ink">{t.common.home}</Link>
        <span className="mx-2">/</span>
        <Link href="/shop" className="hover:text-ink">{t.shop.title}</Link>
        {group && (
          <>
            <span className="mx-2">/</span>
            <Link href={`/shop?group=${group}`} className="hover:text-ink">{group === "HARDWARE" ? t.nav.hardware : t.groups[group]}</Link>
          </>
        )}
      </nav>

      <div className={cn("rounded-[20px] px-5 py-4 sm:py-6 sm:px-8 mb-4 sm:mb-6", isHardware ? "bg-solder text-white" : "bg-white border border-line")}>
        <h1 className="font-display text-xl sm:text-3xl font-semibold">{title}</h1>
        <p className={cn("mt-1 text-sm", isHardware ? "text-white/70" : "text-ink-mute")}>{fmt(t.shop.results, { count: total })}</p>
        {group && (
          <div className="mt-4 flex gap-2 overflow-x-auto scrollbar-none -mx-1 px-1">
            {categories.filter((c) => c.group === group).map((c) => {
              const active = c.id === category?.id;
              return (
                <Link
                  key={c.id}
                  href={`/shop?category=${c.slug}`}
                  className={cn(
                    "chip shrink-0",
                    isHardware
                      ? active ? "bg-copper text-ink border-copper" : "border-white/15 bg-white/5 text-white/90 hover:bg-white/15"
                      : active ? "bg-ink text-white border-ink" : "border-line bg-paper hover:border-ink/30"
                  )}
                >
                  <CategoryIcon name={c.icon} className="h-4 w-4" />
                  {categoryName(c, locale)}
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-[250px_1fr] gap-4 lg:gap-6">
        <aside>
          {/* Phones: filters and sorting share one row; open filters take the full width. */}
          <div className="lg:hidden flex flex-wrap items-start gap-2">
            <details className="panel px-4 py-2 flex-1 min-w-0 open:basis-full open:order-last">
              <summary className="flex items-center gap-2 min-h-7 font-display font-medium cursor-pointer list-none">
                <LuSlidersHorizontal className="h-4 w-4" /> {t.shop.filters}
              </summary>
              {filters}
            </details>
            <Suspense fallback={null}>
              <SortSelect />
            </Suspense>
          </div>
          <div className="hidden lg:block panel p-4 lg:sticky lg:top-[calc(var(--hdr,164px)+12px)] lg:transition-[top] lg:duration-300">
            <p className="flex items-center gap-2 font-display font-medium">
              <LuSlidersHorizontal className="h-4 w-4" /> {t.shop.filters}
            </p>
            {filters}
          </div>
        </aside>

        <section>
          <div className="hidden lg:flex items-center justify-end mb-4">
            <Suspense fallback={null}>
              <SortSelect />
            </Suspense>
          </div>
          {cards.length === 0 ? (
            <div className="panel p-10 text-center">
              <p className="font-display text-lg">{t.shop.empty}</p>
              <p className="text-ink-soft mt-1">{t.shop.emptyHint}</p>
              <Link href="/shop" className="btn-primary mt-5">{t.shop.clear}</Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
              {cards.map((p) => (
                <ProductCard key={p.id} p={p} locale={locale} t={t} />
              ))}
            </div>
          )}
          <Pagination page={page} pages={pages} hrefFor={hrefFor} t={t} />
        </section>
      </div>
    </div>
  );
}
