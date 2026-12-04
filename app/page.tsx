import Link from "next/link";
import { LuArrowRight, LuCheck } from "react-icons/lu";
import HeroHotspots, { type Spot } from "@/components/home/HeroHotspots";
import Newsletter from "@/components/home/Newsletter";
import AddToCartButton from "@/components/product/AddToCartButton";
import ProductCard from "@/components/product/ProductCard";
import { categoryName, productText } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { formatPrice } from "@/lib/money";
import { getCards, getCategories, liveProduct } from "@/lib/queries";
import { groupOpen } from "@/lib/sections";
import { getSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

/** Parts that appear in the hero photo, placed by percentage of the image. */
const HERO_SPOTS = [
  { slug: "arduino-uno-r3-compatible", label: "UNO R3", x: 77, y: 24 },
  { slug: "lcd-16x2-i2c", label: "LCD 16×2 I2C", x: 22, y: 62 },
  { slug: "led-assortment-200", label: "LED 5mm", x: 15, y: 20 },
  { slug: "dht11-temperature-humidity", label: "DHT11", x: 94, y: 85 },
];

type Spec = { key: string; keyEn: string; value: string };

function specOf(specs: unknown, keyEn: string): string | null {
  if (!Array.isArray(specs)) return null;
  const s = (specs as Spec[]).find((x) => x && x.keyEn === keyEn);
  return s ? s.value : null;
}
const pickLang = (value: string | null, ar: boolean) => {
  if (!value) return null;
  const parts = value.split(" / ");
  return parts.length === 2 ? parts[ar ? 0 : 1] : value;
};

function Head({ title, text, href, link }: { title: string; text?: string; href?: string; link?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-[28px] sm:text-[34px] font-semibold leading-tight">{title}</h2>
        {text && <p className="mt-2 text-ink-mute max-w-2xl">{text}</p>}
      </div>
      {href && link && (
        <Link href={href} className="inline-flex items-center gap-1.5 font-medium text-brand hover:text-copper">
          {link} <LuArrowRight className="h-4 w-4 rtl:rotate-180" />
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  const { t, locale } = await getDictionary();
  const h = t.x.home;
  const ar = locale === "ar";
  const settings = await getSettings();
  const open = { hw: groupOpen(settings, "HARDWARE"), study: groupOpen(settings, "STUDY"), style: groupOpen(settings, "STYLE") };
  const categories = (await getCategories()).filter((c) => !c.parentId && groupOpen(settings, c.group));
  const hw = categories.filter((c) => c.group === "HARDWARE");
  const study = categories.filter((c) => c.group === "STUDY");
  const style = categories.filter((c) => c.group === "STYLE");
  const popular = [{ featured: "desc" as const }, { soldCount: "desc" as const }, { createdAt: "desc" as const }];

  const [spotRows, kits, parts, studyCards, counts, guideRows] = await Promise.all([
    prisma.product.findMany({
      where: { AND: [liveProduct, { slug: { in: HERO_SPOTS.map((s) => s.slug) } }] },
      select: { id: true, slug: true, title: true, translations: true, price: true, mainImage: true, stock: true, description: true },
    }),
    prisma.product.findMany({
      where: { AND: [liveProduct, { category: { slug: "kits" } }] },
      orderBy: popular,
      take: 4,
      select: { id: true, slug: true, title: true, translations: true, description: true, price: true, compareAtPrice: true, mainImage: true, stock: true, specs: true },
    }),
    getCards(locale, { category: { group: "HARDWARE", slug: { not: "kits" } } }, popular, 12),
    getCards(locale, { category: { group: "STUDY" } }, popular, 5),
    prisma.product.groupBy({ by: ["categoryId"], where: liveProduct, _count: { _all: true } }),
    prisma.product.findMany({
      where: { AND: [liveProduct, { slug: { in: h.guideRows.map((r) => r.slug) } }] },
      select: { slug: true, price: true },
    }),
  ]);
  const countOf = new Map(counts.map((c) => [c.categoryId, c._count._all]));
  const priceOf = new Map(guideRows.map((g) => [g.slug, g.price]));
  const spots: Spot[] = HERO_SPOTS.flatMap((s) => {
    const p = spotRows.find((r) => r.slug === s.slug);
    return p ? [{ x: s.x, y: s.y, id: p.id, slug: p.slug, title: productText(p, locale).title, label: s.label, price: p.price, image: p.mainImage, stock: p.stock }] : [];
  });
  const bestSlice = parts.slice(0, 6);
  const banners = [
    { group: "STUDY", title: h.studyBanner, text: h.studyBannerText, image: "/img/photos/scene-desk.webp", cats: study },
    { group: "STYLE", title: h.styleBanner, text: h.styleBannerText, image: "/img/photos/canvas-backpack.webp", cats: style },
  ].filter((b) => groupOpen(settings, b.group));

  return (
    <>
      {/* Hero: a real bench photo where every marked part can go straight to the cart */}
      <section className="bg-brand text-white">
        <div className="container grid lg:grid-cols-[1fr_1.1fr] gap-10 lg:gap-16 items-center py-12 lg:py-[72px]">
          <div className="flex flex-col gap-6">
            <span className="self-start inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[13px]">
              <span className="h-2 w-2 rounded-full bg-[#3DDC84]" aria-hidden />
              {h.chip}
            </span>
            <h1 className="font-display font-semibold text-[34px] sm:text-[44px] xl:text-[54px] leading-[1.2] tracking-[-0.015em]">
              {h.heroA}
              <br />
              {h.heroB}
            </h1>
            <p className="text-[17px] sm:text-lg leading-8 text-white/80 max-w-[540px]">{h.heroText}</p>
            {open.hw && <div className="flex flex-wrap gap-3">
              <Link href="/shop?group=HARDWARE" className="btn-copper h-12 px-7 text-base">{h.shopHardware}</Link>
              <Link href="/shop?category=kits" className="btn-outline-light h-12 px-7 text-base font-medium">{h.buildKit}</Link>
            </div>}
            <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/75">
              {h.trust.map((x) => (
                <li key={x} className="inline-flex items-center gap-2"><LuCheck className="h-4 w-4 text-copper-light" />{x}</li>
              ))}
            </ul>
          </div>
          {open.hw && <HeroHotspots image="/img/photos/starter-kit.webp" alt={t.x.home.kitsTitle} spots={spots} hint={h.tapHint} />}
        </div>
      </section>

      {/* Ready kits */}
      {open.hw && kits.length > 0 && (
        <section className="bg-paper py-16 lg:py-[88px]">
          <div className="container flex flex-col gap-9">
            <Head title={h.kitsTitle} text={h.kitsText} href="/shop?category=kits" link={h.allKits} />
            <div className={cn("grid sm:grid-cols-2 gap-5", kits.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4")}>
              {kits.map((k) => {
                const text = productText(k, locale);
                const level = pickLang(specOf(k.specs, "Level"), ar);
                const partsCount = specOf(k.specs, "Parts");
                const includes = specOf(k.specs, "Includes")?.split(",").map((x) => x.trim()).slice(0, 4) ?? [];
                return (
                  <article key={k.id} className="relative flex flex-col bg-white rounded-[14px] border border-line overflow-hidden">
                    <div className="relative">
                      <img src={k.mainImage} alt="" loading="lazy" className="h-[200px] w-full object-cover" />
                      {level && <span className="absolute top-3.5 start-3.5 rounded-[6px] bg-white px-2.5 py-1 text-xs font-medium text-brand">{level}</span>}
                    </div>
                    <div className="flex flex-1 flex-col gap-3 p-5">
                      <h3 className="text-lg font-semibold leading-snug">
                        <Link href={`/product/${k.slug}`} className="after:absolute after:inset-0 after:content-[''] hover:text-brand">{text.title}</Link>
                      </h3>
                      {partsCount && <span className="text-[13px] text-ink-mute">{fmt(h.pieces, { count: partsCount })}</span>}
                      {includes.length > 0 && (
                        <ul className="flex flex-wrap gap-1.5" dir="ltr">
                          {includes.map((x) => <li key={x} className="mono rounded-[4px] bg-paper px-1.5 py-0.5 text-[11px] text-ink-mute">{x}</li>)}
                        </ul>
                      )}
                      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                        <b className="text-xl font-semibold">{formatPrice(k.price, locale)}</b>
                        <div className="relative z-10">
                          <AddToCartButton item={{ id: k.id, slug: k.slug, title: text.title, price: k.price, image: k.mainImage, stock: k.stock }} className="h-9 w-9 rounded-[8px] bg-brand text-white hover:bg-brand-dark" />
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Most ordered parts, then browse by type */}
      {open.hw && <section className="py-16 lg:py-[88px]">
        <div className="container flex flex-col gap-8">
          <Head title={h.bestTitle} text={h.bestText} href="/shop?group=HARDWARE" link={h.allParts} />
          <nav className="flex flex-wrap gap-2" aria-label={h.browseTitle}>
            <Link href="/shop?group=HARDWARE" className="rounded-full bg-ink text-white border border-ink px-4 py-2 text-sm font-medium">{h.all}</Link>
            {hw.filter((c) => c.slug !== "kits").map((c) => (
              <Link key={c.id} href={`/shop?category=${c.slug}`} className="rounded-full bg-white border border-line px-4 py-2 text-sm font-medium hover:border-brand/40">
                {categoryName(c, locale)}
              </Link>
            ))}
          </nav>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {bestSlice.map((p) => <ProductCard key={p.id} p={p} locale={locale} t={t} />)}
          </div>

          <h3 className="sr-only">{h.browseTitle}</h3>
          <ul className="mt-6 grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-4 text-center">
            {hw.map((c) => (
              <li key={c.id}>
                <Link href={`/shop?category=${c.slug}`} className="group grid justify-items-center gap-2 text-ink">
                  <img src={c.image ?? "/img/placeholder.svg"} alt="" loading="lazy" className="h-24 w-24 sm:h-[120px] sm:w-[120px] rounded-full object-cover ring-1 ring-line group-hover:ring-2 group-hover:ring-copper transition" />
                  <b className="font-medium text-[15px] leading-snug">{categoryName(c, locale)}</b>
                  <small className="text-ink-mute">{fmt(h.products, { count: countOf.get(c.id) ?? 0 })}</small>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>}

      {/* First-board guide */}
      {open.hw && <section className="bg-brand text-white py-16 lg:py-[88px]">
        <div className="container">
          <h2 className="font-display text-[28px] sm:text-[34px] font-semibold leading-tight">{h.guideTitle}</h2>
          <p className="mt-2 text-white/70 max-w-2xl">{h.guideText}</p>
          <div className="mt-8 overflow-x-auto rounded-[14px] border border-white/15">
            <table className="w-full min-w-[720px] text-[15px]">
              <thead>
                <tr className="text-start text-sm text-white/60">
                  <th className="p-4 text-start font-normal w-[18%]" />
                  {h.guideRows.map((r, i) => (
                    <th key={r.slug} className={cn("p-4 text-start font-normal", i === 1 && "bg-white/[.06]")}>
                      <span className="mono text-lg font-medium text-white" dir="ltr">{r.name}</span>
                      {i === 1 && <span className="ms-2 rounded-full bg-copper px-2 py-0.5 text-[11px] font-medium text-[#1A0F05] align-middle">{h.mostChosen}</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 border-t border-white/10">
                {([["guideCpu", "cpu"], ["guideMemory", "memory"], ["guideLink", "link"], ["guideBest", "best"]] as const).map(([label, key]) => (
                  <tr key={key}>
                    <th scope="row" className="p-4 text-start font-normal text-white/60 text-sm">{h[label]}</th>
                    {h.guideRows.map((r, i) => (
                      <td key={r.slug} className={cn("p-4 align-top", key !== "best" && "mono text-[14px]", i === 1 && "bg-white/[.06]")}>{r[key]}</td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <td className="p-4" />
                  {h.guideRows.map((r, i) => (
                    <td key={r.slug} className={cn("p-4", i === 1 && "bg-white/[.06]")}>
                      <Link href={`/product/${r.slug}`} className="inline-flex items-center gap-2 rounded-[10px] bg-white/10 hover:bg-white/20 px-4 py-2 text-sm font-medium">
                        {h.view}{priceOf.has(r.slug) && <b className="text-copper-light font-semibold">{formatPrice(priceOf.get(r.slug)!, locale)}</b>}
                      </Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>}

      {/* Study and style */}
      {banners.length > 0 && <section className="bg-paper py-16 lg:py-[88px]">
        <div className="container grid md:grid-cols-2 gap-5">
          {banners.map((b) => (
            <div key={b.group} className="relative h-[340px] sm:h-[380px] overflow-hidden rounded-[16px] text-white">
              <img src={b.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-6 sm:p-8 bg-gradient-to-t from-[#08140F]/90 via-[#08140F]/60 to-transparent pt-24">
                <Link href={`/shop?group=${b.group}`} className="font-display text-[28px] sm:text-[32px] font-semibold hover:underline">{b.title}</Link>
                <p className="text-white/80 max-w-[380px]">{b.text}</p>
                <ul className="flex flex-wrap gap-2 text-[13px]">
                  {b.cats.slice(0, 4).map((c) => (
                    <li key={c.id}>
                      <Link href={`/shop?category=${c.slug}`} className="inline-block rounded-full border border-white/30 bg-white/15 px-3.5 py-1.5 hover:bg-white/25">{categoryName(c, locale)}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>}

      {/* Study picks and partner calls */}
      <section className="py-16 lg:py-[88px]">
        <div className="container flex flex-col gap-8">
          {open.study && <>
          <Head title={h.studyTitle} text={h.studyText} href="/shop?group=STUDY" link={h.allStudy} />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {studyCards.map((p) => <ProductCard key={p.id} p={p} locale={locale} t={t} />)}
          </div>
          </>}
          {settings.tradersEnabled && <div className="mt-8 grid lg:grid-cols-2 gap-5">
            <div className="flex overflow-hidden rounded-[18px] bg-brand text-white">
              <div className="flex-1 flex flex-col items-start gap-3.5 p-7 sm:p-10">
                <b className="font-display text-2xl sm:text-[26px] font-semibold leading-snug">{h.sellTitle}</b>
                <p className="text-white/80 leading-7">{h.sellText}</p>
                <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/75">
                  {h.sellPoints.map((x) => <li key={x} className="inline-flex items-center gap-1.5"><LuCheck className="h-4 w-4 text-copper-light" />{x}</li>)}
                </ul>
                <Link href="/sell" className="btn h-11 px-5 bg-copper-light text-[#1A0F05] hover:bg-copper mt-1">{h.sellCta}</Link>
              </div>
              <img src="/img/photos/scene-hands.webp" alt="" loading="lazy" className="hidden sm:block w-[34%] object-cover" />
            </div>
            <div className="flex overflow-hidden rounded-[18px] bg-ink text-white">
              <div className="flex-1 flex flex-col items-start gap-3.5 p-7 sm:p-10">
                <b className="font-display text-2xl sm:text-[26px] font-semibold leading-snug">{h.deliverTitle}</b>
                <p className="text-white/80 leading-7">{h.deliverText}</p>
                <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/75">
                  {h.deliverPoints.map((x) => <li key={x} className="inline-flex items-center gap-1.5"><LuCheck className="h-4 w-4 text-[#B9E6CF]" />{x}</li>)}
                </ul>
                <Link href="/deliver" className="btn h-11 px-5 bg-[#B9E6CF] text-[#0B2A1D] hover:bg-white mt-1">{h.deliverCta}</Link>
              </div>
              <img src="/img/photos/scene-bench.webp" alt="" loading="lazy" className="hidden sm:block w-[34%] object-cover" />
            </div>
          </div>}
        </div>
      </section>

      <Newsletter />
    </>
  );
}
