import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LuBanknote, LuRotateCcw, LuStore } from "react-icons/lu";
import DeliveryEstimate from "@/components/product/DeliveryEstimate";
import BuyBox from "@/components/product/BuyBox";
import Gallery from "@/components/product/Gallery";
import Price from "@/components/product/Price";
import ProductCard from "@/components/product/ProductCard";
import ReviewForm from "@/components/product/ReviewForm";
import Stars from "@/components/product/Stars";
import { getCurrentUser } from "@/lib/auth";
import { creditFor, UNSPLASH_LICENSE } from "@/lib/credits";
import { categoryName, productImages, productSpecs, productText } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { getSettings } from "@/lib/settings";
import { formatDate } from "@/lib/money";
import { getCards, liveProduct } from "@/lib/queries";
import { groupOpen } from "@/lib/sections";
import { breadcrumbLd, LdJson } from "@/lib/seo";
import ComingSoon from "@/components/ComingSoon";
import { siteUrl } from "@/lib/site";
import { discountPercent } from "@/lib/utils";

type Params = Promise<{ slug: string }>;

async function load(slug: string) {
  return prisma.product.findFirst({
    where: { AND: [liveProduct, { slug }] },
    include: { category: true, seller: { select: { storeName: true, slug: true } } },
  });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const [{ t, locale }, settings] = await Promise.all([getDictionary(), getSettings()]);
  const p = await load(slug);
  if (!p) return {};
  if (!groupOpen(settings, p.category.group)) return { title: t.x.soon.title, robots: { index: false } };
  const text = productText(p, locale);
  return {
    title: text.title,
    description: text.description.slice(0, 160),
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: text.title, description: text.description.slice(0, 160), images: [p.mainImage] },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [{ t, locale }, user, settings] = await Promise.all([getDictionary(), getCurrentUser(), getSettings()]);
  const p = await load(slug);
  if (!p) notFound();
  if (!groupOpen(settings, p.category.group)) return <ComingSoon />;

  const text = productText(p, locale);
  const images = productImages(p);
  const specs = productSpecs(p, locale);
  const off = discountPercent(p.price, p.compareAtPrice);
  const photoCredit = creditFor(p.mainImage);
  const [reviews, wished, related] = await Promise.all([
    prisma.review.findMany({ where: { productId: p.id }, orderBy: { createdAt: "desc" }, take: 20, include: { user: { select: { name: true } } } }),
    user ? prisma.wishlistItem.findUnique({ where: { userId_productId: { userId: user.id, productId: p.id } } }) : null,
    getCards(locale, { categoryId: p.categoryId, id: { not: p.id } }, [{ featured: "desc" }, { soldCount: "desc" }], 5),
  ]);
  const item = { id: p.id, slug: p.slug, title: text.title, price: p.price, image: p.mainImage, stock: p.stock };
  const base = siteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: text.title,
    image: images.map((i) => (i.startsWith("http") ? i : base + i)),
    description: text.description,
    sku: p.sku ?? p.slug,
    brand: p.brand ? { "@type": "Brand", name: p.brand } : undefined,
    offers: {
      "@type": "Offer",
      priceCurrency: "EGP",
      price: p.price,
      url: `${base}/product/${p.slug}`,
      availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: p.condition === "USED" ? "https://schema.org/UsedCondition" : "https://schema.org/NewCondition",
    },
    ...(p.ratingCount > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating.toFixed(1), reviewCount: p.ratingCount } } : {}),
  };

  return (
    <div className="container pt-6">
      <LdJson data={[jsonLd, breadcrumbLd([
        { name: t.common.home, path: "/" },
        { name: p.category.group === "HARDWARE" ? t.nav.hardware : t.groups[p.category.group], path: `/shop?group=${p.category.group}` },
        { name: categoryName(p.category, locale), path: `/shop?category=${p.category.slug}` },
        { name: text.title, path: `/product/${p.slug}` },
      ])]} />
      <nav className="text-sm text-ink-mute mb-4 truncate" aria-label={t.x.soon.crumbs}>
        <Link href="/" className="hover:text-ink">{t.common.home}</Link>
        <span className="mx-2">/</span>
        <Link href={`/shop?group=${p.category.group}`} className="hover:text-ink">
          {p.category.group === "HARDWARE" ? t.nav.hardware : t.groups[p.category.group]}
        </Link>
        <span className="mx-2">/</span>
        <Link href={`/shop?category=${p.category.slug}`} className="hover:text-ink">{categoryName(p.category, locale)}</Link>
      </nav>

      <div className="grid lg:grid-cols-[1.05fr_1fr] gap-8 lg:gap-12 items-start">
        <div>
          <div className="relative">
            <Gallery images={images} alt={text.title} />
            {p.stock <= 0 && <span className="absolute top-3 start-3 z-10 badge bg-copper-tint text-copper-dark">{t.x.soon.title}</span>}
          </div>
          {photoCredit && (
            <p className="mt-2 text-xs text-ink-mute" dir="ltr">
              Photo:{" "}
              <a href={photoCredit.photo} target="_blank" rel="noopener noreferrer" className="hover:underline">{photoCredit.name}</a> on{" "}
              <a href={UNSPLASH_LICENSE} target="_blank" rel="noopener noreferrer" className="hover:underline">Unsplash</a> ·{" "}
              <Link href="/credits" className="hover:underline">{t.footer.credits}</Link>
            </p>
          )}
        </div>

        <div className="lg:sticky lg:top-[calc(var(--hdr,164px)+12px)] lg:transition-[top] lg:duration-300">
          {p.brand && <p className="text-sm text-ink-mute">{p.brand}</p>}
          <h1 className="font-display text-2xl sm:text-[30px] font-semibold leading-tight mt-1">{text.title}</h1>
          {p.ratingCount > 0 && (
            <a href="#reviews" className="mt-2 inline-flex items-center gap-2 text-sm text-ink-soft">
              <Stars value={p.rating} /> {p.rating.toFixed(1)} · {fmt(t.common.reviewsCount, { count: p.ratingCount })}
            </a>
          )}
          <div className="mt-5 flex items-center gap-3">
            <Price price={p.price} compareAt={p.compareAtPrice} locale={locale} size="lg" />
            {off > 0 && <span className="badge bg-sale text-white">{fmt(t.common.off, { percent: off })}</span>}
          </div>
          <p className={`mt-2 text-sm font-medium ${p.stock > 0 ? "text-ok" : "text-sale"}`}>
            {p.stock <= 0 ? t.common.outOfStock : p.stock <= 5 ? fmt(t.common.onlyLeft, { count: p.stock }) : t.common.inStock}
          </p>

          {p.condition === "USED" && (
            <div className="mt-4 rounded-[12px] border border-ink/15 bg-paper p-4">
              <p className="flex flex-wrap items-center gap-2 font-medium">
                <span className="badge bg-ink text-white">{t.x.condition.usedBadge}</span>
                {t.x.condition.productTitle}
              </p>
              {p.conditionNote && <p className="mt-2 text-[15px] text-ink-soft whitespace-pre-line">{p.conditionNote}</p>}
            </div>
          )}

          <div className="mt-6">
            <BuyBox item={item} wished={!!wished} />
          </div>

          <ul className="mt-6 panel divide-y divide-line">
            <DeliveryEstimate shippingFee={settings.shippingFee} freeThreshold={settings.freeShippingThreshold} rates={settings.shippingRates as Record<string, number>} />
            <li className="flex items-center gap-3 p-3.5 text-[15px]"><LuBanknote className="h-5 w-5 text-copper" /> {t.product.cod}</li>
            <li className="flex items-center gap-3 p-3.5 text-[15px]"><LuRotateCcw className="h-5 w-5 text-copper" /> {t.product.returns.replace("14", String(settings.returnWindowDays))}</li>
            <li className="flex items-center gap-3 p-3.5 text-[15px]">
              <LuStore className="h-5 w-5 text-copper" />
              {p.seller ? (
                <span>
                  {fmt(t.common.soldBy, { store: p.seller.storeName })}
                  {settings.tradersEnabled && (
                    <>
                      {" · "}
                      <Link href={`/store/${p.seller.slug}`} className="link">{t.product.visitStore}</Link>
                    </>
                  )}
                </span>
              ) : (
                t.common.soldByNetrixo
              )}
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-12 grid lg:grid-cols-[1.05fr_1fr] gap-8 lg:gap-12">
        <section>
          <h2 className="section-title text-xl md:text-2xl">{t.product.description}</h2>
          <div className="mt-3 text-[16px] leading-8 text-ink-soft whitespace-pre-line max-w-[70ch]">{text.description}</div>
        </section>
        {specs.length > 0 && (
          <section>
            <h2 className="section-title text-xl md:text-2xl">{t.product.specs}</h2>
            <dl className="mt-3 panel divide-y divide-line">
              {specs.map((s) => (
                <div key={s.key} className="grid grid-cols-[40%_1fr] gap-3 p-3.5 text-[15px]">
                  <dt className="text-ink-mute">{s.key}</dt>
                  <dd className="font-medium" dir="auto">{s.value}</dd>
                </div>
              ))}
              {p.sku && (
                <div className="grid grid-cols-[40%_1fr] gap-3 p-3.5 text-[15px]">
                  <dt className="text-ink-mute">{t.product.sku}</dt>
                  <dd className="font-medium">{p.sku}</dd>
                </div>
              )}
            </dl>
          </section>
        )}
      </div>

      <section id="reviews" className="mt-12 grid lg:grid-cols-[1.05fr_1fr] gap-8 lg:gap-12">
        <div>
          <h2 className="section-title text-xl md:text-2xl">{t.product.reviews}</h2>
          {reviews.length === 0 ? (
            <p className="mt-3 text-ink-soft">{t.product.noReviews}</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {reviews.map((r) => (
                <li key={r.id} className="panel p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-medium">{r.user.name.split(" ")[0]}</span>
                    <span className="text-xs text-ink-mute">{formatDate(r.createdAt, locale)}</span>
                  </div>
                  <Stars value={r.rating} />
                  {r.comment && <p className="mt-2 text-ink-soft text-[15px] leading-7">{r.comment}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="panel p-5 h-fit">
          <h3 className="font-display font-medium text-lg mb-3">{t.product.writeReview}</h3>
          {user ? (
            <ReviewForm productId={p.id} />
          ) : (
            <p className="text-ink-soft">
              <Link href={`/login?callbackUrl=/product/${p.slug}`} className="link">{t.nav.login}</Link> · {t.product.reviewLogin}
            </p>
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="section-title mb-5">{t.product.related}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            {related.map((r) => (
              <ProductCard key={r.id} p={r} locale={locale} t={t} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
