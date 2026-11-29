import Link from "next/link";
import { LuArrowRight, LuBanknote, LuCircleCheck, LuMessageCircle, LuRotateCcw, LuTruck } from "react-icons/lu";
import CategoryIcon from "@/components/CategoryIcon";
import Newsletter from "@/components/home/Newsletter";
import SectionHead from "@/components/home/SectionHead";
import ProductCard from "@/components/product/ProductCard";
import { categoryName } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { getCards, getCategories, liveProduct } from "@/lib/queries";


export default async function HomePage() {
  const { t, locale } = await getDictionary();
  const categories = await getCategories();
  const hw = categories.filter((c) => c.group === "HARDWARE" && !c.parentId);
  const study = categories.filter((c) => c.group === "STUDY" && !c.parentId);
  const style = categories.filter((c) => c.group === "STYLE" && !c.parentId);

  const featuredOrder = [{ featured: "desc" as const }, { soldCount: "desc" as const }, { createdAt: "desc" as const }];
  const [parts, kits, studyCards, styleCards, newest, covers] = await Promise.all([
    getCards(locale, { category: { group: "HARDWARE", slug: { not: "kits" } } }, featuredOrder, 10),
    getCards(locale, { category: { slug: "kits" } }, featuredOrder, 4),
    getCards(locale, { category: { group: "STUDY" } }, featuredOrder, 5),
    getCards(locale, { category: { group: "STYLE" } }, featuredOrder, 5),
    getCards(locale, {}, { createdAt: "desc" }, 5),
    Promise.all(
      [...study, ...style].map((c) =>
        prisma.product.findFirst({
          where: { AND: [liveProduct, { categoryId: c.id }] },
          orderBy: [{ featured: "desc" }, { createdAt: "asc" }],
          select: { mainImage: true },
        })
      )
    ),
  ]);
  const coverOf = new Map([...study, ...style].map((c, i) => [c.id, covers[i]?.mainImage ?? "/img/placeholder.svg"]));
  const trustIcons = [LuBanknote, LuTruck, LuRotateCcw, LuMessageCircle];

  return (
    <>
      {/* Hero: the electronics lab */}
      <section className="container pt-6">
        <div className="relative overflow-hidden rounded-[24px] bg-solder trace-bg text-white">
          <div className="grid lg:grid-cols-[1.05fr_1fr] items-center">
            <div className="relative z-10 px-6 py-10 sm:px-10 lg:py-16 lg:ps-14">
              <h1 className="font-display font-semibold text-[34px] leading-[1.15] sm:text-5xl lg:text-[54px] max-w-[15ch]">
                {t.home.heroTitle}
              </h1>
              <p className="mt-5 text-white/75 text-[17px] leading-8 max-w-[52ch]">{t.home.heroText}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/shop?group=HARDWARE" className="btn-copper h-12 px-6 text-base">
                  {t.home.heroCta}
                </Link>
                <Link href="/shop?category=kits" className="btn h-12 px-6 text-base bg-white/10 text-white hover:bg-white/20">
                  {t.home.heroCta2}
                </Link>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
                {t.home.heroPoints.map((p) => (
                  <li key={p} className="inline-flex items-center gap-2">
                    <LuCircleCheck className="h-4 w-4 text-copper-light" /> {p}
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative h-[280px] sm:h-[380px] lg:h-full lg:min-h-[520px]">
              <img src="/img/hero-board.svg" alt="" className="absolute inset-0 h-full w-full object-contain lg:object-cover object-center" />
            </div>
          </div>
          <nav aria-label={t.nav.hardware} className="relative z-10 border-t border-white/10 bg-solder-deep/60">
            <ul className="flex gap-2 overflow-x-auto scrollbar-none px-6 sm:px-10 lg:px-14 py-4">
              {hw.map((c) => (
                <li key={c.id} className="shrink-0">
                  <Link
                    href={`/shop?category=${c.slug}`}
                    className="inline-flex items-center gap-2 h-10 ps-3 pe-4 rounded-full bg-white/[0.07] hover:bg-white/15 text-[15px] text-white/90 border border-white/10"
                  >
                    <CategoryIcon name={c.icon} className="h-4 w-4 text-copper-light" />
                    {categoryName(c, locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>

      {/* Parts */}
      <section className="container mt-14">
        <SectionHead title={t.home.popularParts} text={t.home.labText} href="/shop?group=HARDWARE" linkLabel={t.common.seeAll} />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {parts.map((p) => (
            <ProductCard key={p.id} p={p} locale={locale} t={t} />
          ))}
        </div>
      </section>

      {/* Kits */}
      {kits.length > 0 && (
        <section className="container mt-14">
          <div className="rounded-[24px] bg-copper-tint p-5 sm:p-8 lg:p-10 border border-copper/20">
            <SectionHead title={t.home.kitsTitle} text={t.home.kitsText} href="/shop?category=kits" linkLabel={t.common.seeAll} />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {kits.map((p) => (
                <ProductCard key={p.id} p={p} locale={locale} t={t} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Study */}
      <section className="container mt-16">
        <SectionHead title={t.home.studyTitle} text={t.home.studyText} href="/shop?group=STUDY" linkLabel={t.common.seeAll} />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-4">
          {study.map((c) => (
            <Link key={c.id} href={`/shop?category=${c.slug}`} className="group flex items-center gap-3 panel p-2.5 pe-4 hover:border-ink/25">
              <img src={coverOf.get(c.id)} alt="" className="h-16 w-16 rounded-[10px] object-cover" />
              <span className="font-display font-medium text-[15px] leading-tight">{categoryName(c, locale)}</span>
            </Link>
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {studyCards.map((p) => (
            <ProductCard key={p.id} p={p} locale={locale} t={t} />
          ))}
        </div>
      </section>

      {/* Style */}
      <section className="container mt-16">
        <SectionHead title={t.home.styleTitle} text={t.home.styleText} href="/shop?group=STYLE" linkLabel={t.common.seeAll} />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4 mb-4">
          {style.map((c) => (
            <Link key={c.id} href={`/shop?category=${c.slug}`} className="group relative overflow-hidden rounded-card border border-line bg-white">
              <img src={coverOf.get(c.id)} alt="" className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <span className="block px-3 py-2.5 font-display font-medium text-[15px]">{categoryName(c, locale)}</span>
            </Link>
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {styleCards.map((p) => (
            <ProductCard key={p.id} p={p} locale={locale} t={t} />
          ))}
        </div>
      </section>

      {/* Sell */}
      <section className="container mt-16">
        <div className="rounded-[24px] bg-brand text-white p-6 sm:p-10 lg:p-12 grid lg:grid-cols-[1.3fr_auto] gap-6 items-center">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold">{t.home.sellTitle}</h2>
            <p className="mt-3 text-white/80 max-w-[60ch] leading-7">{t.home.sellText}</p>
          </div>
          <Link href="/sell" className="btn h-12 px-6 bg-white text-brand hover:bg-brand-tint text-base">
            {t.home.sellCta}
            <LuArrowRight className="h-4 w-4 rtl:rotate-180" />
          </Link>
        </div>
      </section>

      {/* New arrivals */}
      <section className="container mt-16">
        <SectionHead title={t.home.newArrivals} href="/shop?sort=newest" linkLabel={t.common.seeAll} />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {newest.map((p) => (
            <ProductCard key={p.id} p={p} locale={locale} t={t} />
          ))}
        </div>
      </section>

      {/* Trust */}
      <section className="container mt-16">
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-line rounded-card overflow-hidden border border-line">
          {t.home.trust.map((item, i) => {
            const Icon = trustIcons[i];
            return (
              <li key={item.title} className="bg-white p-5 flex gap-3.5">
                <Icon className="h-6 w-6 text-solder shrink-0 mt-0.5" />
                <div>
                  <p className="font-display font-medium">{item.title}</p>
                  <p className="text-sm text-ink-soft mt-0.5">{item.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <Newsletter />
    </>
  );
}
