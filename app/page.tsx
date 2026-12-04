import Link from "next/link";
import { Suspense } from "react";
import { LuArrowLeft, LuArrowRight, LuBackpack, LuCheck, LuCpu, LuGraduationCap, LuWrench } from "react-icons/lu";
import HeroHotspots, { type Spot } from "@/components/home/HeroHotspots";
import Newsletter from "@/components/home/Newsletter";
import CardCartControl from "@/components/product/CardCartControl";
import ProductCard from "@/components/product/ProductCard";
import type { CardProduct } from "@/lib/queries";
import { categoryName, productText } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { formatPrice } from "@/lib/money";
import { getCards, getCategories, liveProduct } from "@/lib/queries";
import { groupOpen } from "@/lib/sections";
import { getSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";
import { LdJson, siteLd } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = { alternates: { canonical: "/" } };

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

function Head({ id, title, text, href, link }: { id?: string; title: string; text?: string; href?: string; link?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div>
        <h2 id={id} className="font-display text-[24px] sm:text-[30px] font-semibold leading-tight">{title}</h2>
        {text && <p className="mt-1.5 text-ink-mute max-w-2xl">{text}</p>}
      </div>
      {href && link && (
        <Link href={href} className="inline-flex min-h-11 items-center gap-1.5 font-medium text-brand hover:text-copper">
          {link} <LuArrowRight className="h-4 w-4 rtl:rotate-180" />
        </Link>
      )}
    </div>
  );
}

/** Swipeable row on phones (with a partial card showing it scrolls), a plain grid from sm up. */
function Rail({ items, locale, t, cols = "lg:grid-cols-6" }: { items: CardProduct[]; locale: Parameters<typeof ProductCard>[0]["locale"]; t: Parameters<typeof ProductCard>[0]["t"]; cols?: string }) {
  return (
    <ul className={cn("-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0", cols)}>
      {items.map((p) => (
        <li key={p.id} className="flex w-[46%] shrink-0 snap-start sm:w-auto [&>article]:w-full">
          <ProductCard p={p} locale={locale} t={t} />
        </li>
      ))}
    </ul>
  );
}

export default async function HomePage() {
  const { t, locale } = await getDictionary();
  const h = t.x.home;
  const sx = t.x.services;
  const ar = locale === "ar";
  const settings = await getSettings();
  const open = { hw: groupOpen(settings, "HARDWARE"), study: groupOpen(settings, "STUDY"), style: groupOpen(settings, "STYLE") };
  // The four doors, in the owner's order. Services comes first and is the largest.
  const doors = [
    open.hw && { href: "/shop?group=HARDWARE", title: t.nav.hardware, text: h.doorHardware, Icon: LuCpu },
    open.study && { href: "/shop?group=STUDY", title: t.groups.STUDY, text: h.doorStudy, Icon: LuGraduationCap },
    open.style && { href: "/shop?group=STYLE", title: t.groups.STYLE, text: h.doorStyle, Icon: LuBackpack },
  ].filter((d): d is { href: string; title: string; text: string; Icon: typeof LuCpu } => !!d);
  const Arrow = ar ? LuArrowLeft : LuArrowRight;


  return (
    <>
      <LdJson data={siteLd(settings, t.meta.title.split(" — ")[0], t.meta.description)} />
      {/* What this is, then the four doors: all of it inside the first phone screen */}
      <section className="bg-brand text-white">
        <div className="container py-5 sm:py-10 lg:py-14">
          <h1 className="font-display font-semibold text-[22px] sm:text-[34px] lg:text-[44px] leading-[1.3] tracking-[-0.01em] max-w-[30ch]">
            {h.heroA} <span className="text-white/75">{h.heroB}</span>
          </h1>
          <nav aria-label={h.doorsLabel} className="mt-4 sm:mt-8 grid grid-cols-3 gap-2.5 sm:gap-4 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
            {settings.servicesEnabled && (
              <Link
                href="/services"
                className="group col-span-3 lg:col-span-1 flex flex-col gap-1.5 rounded-[14px] bg-copper-light p-4 sm:p-6 text-[#1A0F05] hover:bg-copper transition-colors"
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="font-display text-xl sm:text-2xl font-semibold">{sx.homeTitle}</span>
                  <LuWrench className="h-6 w-6 shrink-0" aria-hidden />
                </span>
                <span className="text-[14px] sm:text-[15px] leading-6">{sx.homeText}</span>
                <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold">
                  {sx.homeCta} <Arrow className="h-4 w-4 transition-transform group-hover:-translate-x-0.5 rtl:group-hover:translate-x-0.5" />
                </span>
              </Link>
            )}
            {doors.map(({ href, title, text, Icon }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex flex-col gap-1.5 rounded-[14px] border border-white/15 bg-white/[.08] p-3 sm:p-5 hover:bg-white/15 transition-colors",
                  doors.length === 1 && "col-span-3 lg:col-span-1",
                  doors.length === 2 && "col-span-3 min-[420px]:col-span-1"
                )}
              >
                <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-copper-light" aria-hidden />
                <span className="font-display text-[15px] sm:text-lg font-semibold leading-snug">{title}</span>
                <span className="hidden sm:block text-sm text-white/70 leading-6">{text}</span>
              </Link>
            ))}
          </nav>
        </div>
      </section>

      {/* The product sections need the catalogue; they stream in after the doors so the first screen is not kept waiting. */}
      <Suspense fallback={<div className="min-h-[70vh]" aria-hidden />}>
        <HomeSections />
      </Suspense>

      <section className="bg-paper border-y border-line">
        <ul className="container flex flex-wrap justify-center gap-x-8 gap-y-2 py-5 text-sm text-ink-soft">
          {h.trust.map((x) => (
            <li key={x} className="inline-flex items-center gap-2"><LuCheck className="h-4 w-4 text-ok" />{fmt(x, { days: settings.returnWindowDays })}</li>
          ))}
        </ul>
      </section>

      <Newsletter />
    </>
  );
}

async function HomeSections() {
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
  const none = Promise.resolve([]);

  const [spotRows, kits, parts, studyCards, styleCards, guideRows] = await Promise.all([
    open.hw
      ? prisma.product.findMany({
          where: { AND: [liveProduct, { slug: { in: HERO_SPOTS.map((s) => s.slug) } }] },
          select: { id: true, slug: true, title: true, translations: true, price: true, mainImage: true, stock: true, description: true },
        })
      : none,
    open.hw
      ? prisma.product.findMany({
          where: { AND: [liveProduct, { category: { slug: "kits" } }] },
          orderBy: popular,
          take: 4,
          select: { id: true, slug: true, title: true, translations: true, description: true, price: true, compareAtPrice: true, mainImage: true, stock: true, specs: true },
        })
      : none,
    open.hw ? getCards(locale, { category: { group: "HARDWARE", slug: { not: "kits" } } }, popular, 6) : none,
    open.study ? getCards(locale, { category: { group: "STUDY" } }, popular, 6) : none,
    open.style ? getCards(locale, { category: { group: "STYLE" } }, popular, 6) : none,
    open.hw
      ? prisma.product.findMany({ where: { AND: [liveProduct, { slug: { in: h.guideRows.map((r) => r.slug) } }] }, select: { slug: true, price: true } })
      : none,
  ]);
  const priceOf = new Map(guideRows.map((g) => [g.slug, g.price]));
  const spots: Spot[] = HERO_SPOTS.flatMap((s) => {
    const p = spotRows.find((r) => r.slug === s.slug);
    return p ? [{ x: s.x, y: s.y, id: p.id, slug: p.slug, title: productText(p, locale).title, label: s.label, price: p.price, image: p.mainImage, stock: p.stock }] : [];
  });

  const chips = (cats: typeof categories, group: string) => (
    <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:flex-wrap sm:px-0" aria-label={h.browseTitle}>
      <Link href={`/shop?group=${group}`} className="shrink-0 rounded-full border border-ink bg-ink px-4 py-2 text-sm font-medium text-white">{h.all}</Link>
      {cats.map((c) => (
        <Link key={c.id} href={`/shop?category=${c.slug}`} className="shrink-0 rounded-full border border-line bg-white px-4 py-2 text-sm font-medium hover:border-brand/40">
          {categoryName(c, locale)}
        </Link>
      ))}
    </nav>
  );

  return (
    <>
      {/* Electronics lab: labelled bench photo, ready kits, the most ordered parts, and the first-board guide */}
      {open.hw && (
        <section className="py-10 lg:py-16" aria-labelledby="lab">
          <div className="container flex flex-col gap-6">
            <Head id="lab" title={t.nav.hardware} text={h.heroText} href="/shop?group=HARDWARE" link={h.seeAll} />
            {chips(hw.filter((c) => c.slug !== "kits"), "HARDWARE")}

            {kits.length > 0 && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:items-start">
                {spots.length > 0 && <HeroHotspots image="/img/photos/starter-kit.webp" alt={h.kitsTitle} spots={spots} hint={h.tapHint} />}
                <div className="flex flex-col gap-3">
                  <div className="flex items-end justify-between gap-3">
                    <h3 className="font-display text-xl font-semibold">{h.kitsTitle}</h3>
                    <Link href="/shop?category=kits" className="inline-flex min-h-11 items-center text-sm font-medium text-brand hover:text-copper">{h.allKits}</Link>
                  </div>
                  <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0">
                    {kits.map((k) => {
                      const text = productText(k, locale);
                      const level = pickLang(specOf(k.specs, "Level"), ar);
                      const partsCount = specOf(k.specs, "Parts");
                      return (
                        <li key={k.id} className="relative flex w-[78%] shrink-0 snap-start gap-3 rounded-[14px] border border-line bg-white p-3 sm:w-auto">
                          <img src={k.mainImage} alt="" loading="lazy" className="h-24 w-24 shrink-0 rounded-[10px] object-cover" />
                          <div className="flex min-w-0 flex-1 flex-col gap-1">
                            <h4 className="text-[15px] font-semibold leading-snug line-clamp-2">
                              <Link href={`/product/${k.slug}`} className="after:absolute after:inset-0 after:content-[''] hover:text-brand">{text.title}</Link>
                            </h4>
                            <span className="text-xs text-ink-mute">{[level, partsCount && fmt(h.pieces, { count: partsCount })].filter(Boolean).join(" · ")}</span>
                            <b className="font-semibold">{formatPrice(k.price, locale)}</b>
                            <CardCartControl item={{ id: k.id, slug: k.slug, title: text.title, price: k.price, image: k.mainImage, stock: k.stock }} className="relative z-10 mt-auto w-full" />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            )}

            {parts.length > 0 && (
              <div className="flex flex-col gap-3">
                <div className="flex items-end justify-between gap-3">
                  <h3 className="font-display text-xl font-semibold">{h.bestTitle}</h3>
                  <Link href="/shop?group=HARDWARE&sort=popular" className="inline-flex min-h-11 items-center text-sm font-medium text-brand hover:text-copper">{h.seeAll}</Link>
                </div>
                <Rail items={parts} locale={locale} t={t} />
              </div>
            )}
          </div>
        </section>
      )}

      {open.hw && (
        <section className="bg-brand text-white py-10 lg:py-16">
          <div className="container">
            <h2 className="font-display text-[24px] sm:text-[30px] font-semibold leading-tight">{h.guideTitle}</h2>
            <p className="mt-1.5 text-white/70 max-w-2xl">{h.guideText}</p>
            <div className="mt-6 overflow-x-auto rounded-[14px] border border-white/15" tabIndex={0} aria-label={h.guideTitle}>
              <table className="w-full min-w-[720px] text-[15px]">
                <thead>
                  <tr className="text-start text-sm text-white/60">
                    <th className="p-4 text-start font-normal w-[18%]" />
                    {h.guideRows.map((r, i) => (
                      <th key={r.slug} scope="col" className={cn("p-4 text-start font-normal", i === 1 && "bg-white/[.06]")}>
                        <span className="mono text-lg font-medium text-white" dir="ltr">{r.name}</span>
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
                        <Link href={`/product/${r.slug}`} className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-white/10 hover:bg-white/20 px-4 text-sm font-medium">
                          {h.view}{priceOf.has(r.slug) && <b className="text-copper-tint font-semibold">{formatPrice(priceOf.get(r.slug)!, locale)}</b>}
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {open.study && studyCards.length > 0 && (
        <section className="bg-paper py-10 lg:py-16" aria-labelledby="study">
          <div className="container flex flex-col gap-5">
            <Head id="study" title={t.groups.STUDY} text={h.studyBannerText} href="/shop?group=STUDY" link={h.seeAll} />
            {chips(study, "STUDY")}
            <Rail items={studyCards} locale={locale} t={t} />
          </div>
        </section>
      )}

      {open.style && styleCards.length > 0 && (
        <section className="py-10 lg:py-16" aria-labelledby="style">
          <div className="container flex flex-col gap-5">
            <Head id="style" title={t.groups.STYLE} text={h.styleBannerText} href="/shop?group=STYLE" link={h.seeAll} />
            {chips(style, "STYLE")}
            <Rail items={styleCards} locale={locale} t={t} />
          </div>
        </section>
      )}

      {/* Sellers and couriers sit at the bottom, and only while that programme is open */}
      {settings.tradersEnabled && (
        <section className="py-10 lg:py-14 border-t border-line" aria-labelledby="partners">
          <div className="container">
            <h2 id="partners" className="font-display text-xl font-semibold">{h.partnersTitle}</h2>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              {[
                { title: h.sellTitle, text: h.sellText, points: h.sellPoints, href: "/sell", cta: h.sellCta },
                { title: h.deliverTitle, text: h.deliverText, points: h.deliverPoints, href: "/deliver", cta: h.deliverCta },
              ].map((b) => (
                <div key={b.href} className="flex flex-col items-start gap-2.5 rounded-[14px] border border-line bg-white p-5 sm:p-6">
                  <b className="font-display text-lg font-semibold leading-snug">{b.title}</b>
                  <p className="text-ink-soft leading-7">{b.text}</p>
                  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-mute">
                    {b.points.map((x) => <li key={x} className="inline-flex items-center gap-1.5"><LuCheck className="h-4 w-4 text-ok" />{x}</li>)}
                  </ul>
                  <Link href={b.href} className="btn-outline h-11 px-5 mt-1">{b.cta}</Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

    </>
  );
}
