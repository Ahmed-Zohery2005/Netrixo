import Link from "next/link";
import StatCard from "@/components/dashboard/StatCard";
import { requireApprovedSeller } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate, formatPrice } from "@/lib/money";

export default async function SellerHome() {
  const { seller } = await requireApprovedSeller();
  const { t, locale } = await getDictionary();
  const [live, pending, lowStock, delivered, recent] = await Promise.all([
    prisma.product.count({ where: { sellerId: seller.id, status: "APPROVED" } }),
    prisma.product.count({ where: { sellerId: seller.id, status: "PENDING" } }),
    prisma.product.count({ where: { sellerId: seller.id, status: "APPROVED", stock: { lte: 5 } } }),
    prisma.orderItem.findMany({ where: { sellerId: seller.id, order: { status: "DELIVERED" } }, select: { price: true, quantity: true } }),
    prisma.orderItem.findMany({
      where: { sellerId: seller.id },
      orderBy: { order: { createdAt: "desc" } },
      take: 8,
      include: { order: { select: { number: true, createdAt: true, status: true } } },
    }),
  ]);
  const gross = delivered.reduce((s, i) => s + i.price * i.quantity, 0);
  const net = Math.round(gross * (1 - seller.commissionRate / 100));
  const orderCount = await prisma.order.count({ where: { items: { some: { sellerId: seller.id } } } });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold">{t.dashboard.overview}</h1>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard label={t.dashboard.earnings} value={formatPrice(net, locale)} />
        <StatCard label={t.dashboard.ordersCount} value={orderCount} href="/seller/orders" />
        <StatCard label={t.dashboard.products} value={live} href="/seller/products" />
        <StatCard label={t.dashboard.pendingProducts} value={pending} href="/seller/products" tone={pending ? "alert" : "plain"} />
      </div>
      {lowStock > 0 && (
        <p className="panel p-4 text-sm bg-copper-tint border-copper/30">
          {t.dashboard.lowStock}: <strong>{lowStock}</strong>
        </p>
      )}
      <section className="panel">
        <h2 className="font-display font-medium p-4 border-b border-line">{t.dashboard.latestOrders}</h2>
        {recent.length === 0 ? (
          <p className="p-6 text-ink-soft">{t.dashboard.noData}</p>
        ) : (
          <ul className="divide-y divide-line">
            {recent.map((i) => (
              <li key={i.id} className="p-4 flex items-center gap-3">
                <img src={i.image} alt="" className="h-10 w-10 rounded-lg object-cover border border-line" />
                <div className="flex-1 min-w-0">
                  <p className="truncate text-[15px]">{i.title}</p>
                  <p className="text-xs text-ink-mute" dir="ltr">{i.order.number} · {formatDate(i.order.createdAt, locale)}</p>
                </div>
                <span className="text-sm">{i.quantity} ×</span>
                <span className="font-medium">{formatPrice(i.price, locale)}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="p-4 border-t border-line">
          <Link href="/seller/orders" className="link text-sm">{t.common.seeAll}</Link>
        </div>
      </section>
    </div>
  );
}
