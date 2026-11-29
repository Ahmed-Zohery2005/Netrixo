import type { Metadata } from "next";
import Link from "next/link";
import ProductCard from "@/components/product/ProductCard";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { cardSelect, toCard } from "@/lib/queries";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.nav.wishlist, robots: { index: false } };
}

export default async function WishlistPage() {
  const user = await requireUser("/wishlist");
  const { t, locale } = await getDictionary();
  const items = await prisma.wishlistItem.findMany({
    where: { userId: user.id, product: { status: "APPROVED" } },
    orderBy: { createdAt: "desc" },
    select: { product: { select: cardSelect } },
  });
  return (
    <div className="container pt-8">
      <h1 className="font-display text-3xl font-semibold mb-6">{t.nav.wishlist}</h1>
      {items.length === 0 ? (
        <div className="panel p-10 text-center">
          <p className="text-ink-soft">{t.account.wishlistEmpty}</p>
          <Link href="/shop" className="btn-primary mt-4">{t.cart.continue}</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {items.map((i) => (
            <ProductCard key={i.product.id} p={toCard(i.product, locale)} locale={locale} t={t} />
          ))}
        </div>
      )}
    </div>
  );
}
