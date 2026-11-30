import Link from "next/link";
import { requireTeam } from "@/lib/auth";
import { can } from "@/lib/permissions";
import StatCard from "@/components/dashboard/StatCard";
import StatusBadge from "@/components/order/StatusBadge";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate, formatPrice } from "@/lib/money";

export default async function AdminHome() {
  const user = await requireTeam();
  const { t, locale } = await getDictionary();
  const reports = can(user, "REPORTS");
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const { lowStockThreshold } = await getSettings();
  const [revenue, orders30, pendingProducts, pendingSellers, lowStock, customers, latest, byStatus] = await Promise.all([
    prisma.order.aggregate({ where: { status: { not: "CANCELLED" }, createdAt: { gte: since } }, _sum: { total: true } }),
    prisma.order.count({ where: { createdAt: { gte: since } } }),
    prisma.product.count({ where: { status: "PENDING" } }),
    prisma.seller.count({ where: { status: "PENDING" } }),
    prisma.product.count({ where: { status: "APPROVED", stock: { lte: lowStockThreshold } } }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.order.groupBy({ by: ["status"], _count: true }),
  ]);
  const statusCount = Object.fromEntries(byStatus.map((s) => [s.status, s._count]));

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold">{t.dashboard.overview}</h1>
      <div className="grid grid-cols-2 xl:grid-cols-3 gap-3">
        {reports && <StatCard label={`${t.dashboard.revenue} (30d)`} value={formatPrice(revenue._sum.total ?? 0, locale)} />}
        <StatCard label={`${t.dashboard.ordersCount} (30d)`} value={orders30} href="/admin/orders" />
        {reports && <StatCard label={t.dashboard.customers} value={customers} href="/admin/users" />}
        <StatCard label={t.dashboard.pendingProducts} value={pendingProducts} href="/admin/products?status=PENDING" tone={pendingProducts ? "alert" : "plain"} />
        <StatCard label={t.dashboard.pendingSellers} value={pendingSellers} href="/admin/sellers?status=PENDING" tone={pendingSellers ? "alert" : "plain"} />
        <StatCard label={t.dashboard.lowStock} value={lowStock} href="/admin/products?stock=low" />
      </div>
      <div className="flex flex-wrap gap-2">
        {(["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"] as const).map((s) => (
          <Link key={s} href={`/admin/orders?status=${s}`} className="chip border-line bg-white hover:border-ink/30">
            {t.order.statuses[s]} <span className="font-semibold">{statusCount[s] ?? 0}</span>
          </Link>
        ))}
      </div>
      {can(user, "ORDERS") && <section className="panel">
        <h2 className="font-display font-medium p-4 border-b border-line">{t.dashboard.latestOrders}</h2>
        {latest.length === 0 ? (
          <p className="p-6 text-ink-soft">{t.dashboard.noData}</p>
        ) : (
          <ul className="divide-y divide-line">
            {latest.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="p-4 flex flex-wrap items-center gap-3 hover:bg-paper">
                  <span className="font-medium" dir="ltr">{o.number}</span>
                  <span className="text-sm text-ink-mute">{o.fullName}</span>
                  <span className="text-sm text-ink-mute">{formatDate(o.createdAt, locale, true)}</span>
                  <StatusBadge status={o.status} t={t} className="ms-auto" />
                  <span className="font-medium">{formatPrice(o.total, locale)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>}
    </div>
  );
}
