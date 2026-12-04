import type { Metadata } from "next";
import ComingSoon from "@/components/ComingSoon";
import { getSettings } from "@/lib/settings";
import { notFound } from "next/navigation";
import { LuMapPin, LuStore } from "react-icons/lu";
import ProductCard from "@/components/product/ProductCard";
import { prisma } from "@/lib/db";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate } from "@/lib/money";
import { getCards } from "@/lib/queries";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  if (!(await getSettings()).tradersEnabled) return { robots: { index: false } };
  const s = await prisma.seller.findFirst({ where: { slug, status: "APPROVED" } });
  return s ? { title: s.storeName, description: s.description ?? undefined, alternates: { canonical: `/store/${s.slug}` } } : {};
}

export default async function StorePage({ params }: { params: Params }) {
  if (!(await getSettings()).tradersEnabled) return <ComingSoon />;
  const { slug } = await params;
  const { t, locale } = await getDictionary();
  const seller = await prisma.seller.findFirst({ where: { slug, status: "APPROVED" } });
  if (!seller) notFound();
  const cards = await getCards(locale, { sellerId: seller.id }, [{ featured: "desc" }, { createdAt: "desc" }], 60);

  return (
    <div className="container pt-6">
      <div className="panel p-6 sm:p-8 flex flex-wrap items-center gap-5">
        {seller.logo ? (
          <img src={seller.logo} alt="" className="h-20 w-20 rounded-2xl object-cover border border-line" />
        ) : (
          <span className="h-20 w-20 rounded-2xl bg-solder grid place-items-center text-copper-light"><LuStore className="h-9 w-9" /></span>
        )}
        <div className="flex-1 min-w-[200px]">
          <h1 className="font-display text-3xl font-semibold">{seller.storeName}</h1>
          <p className="mt-1 text-sm text-ink-mute inline-flex items-center gap-1.5">
            <LuMapPin className="h-4 w-4" /> {seller.city} · {fmt(t.store.since, { date: formatDate(seller.createdAt, locale) })}
          </p>
          {seller.description && <p className="mt-3 text-ink-soft max-w-[70ch]">{seller.description}</p>}
        </div>
      </div>
      <h2 className="section-title mt-10 mb-5">{t.store.products}</h2>
      {cards.length === 0 ? (
        <p className="panel p-8 text-center text-ink-soft">{t.store.empty}</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {cards.map((p) => <ProductCard key={p.id} p={p} locale={locale} t={t} />)}
        </div>
      )}
    </div>
  );
}
