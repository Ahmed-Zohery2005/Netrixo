import Link from "next/link";
import { redirect } from "next/navigation";
import { requireTeam } from "@/lib/auth";
import { can } from "@/lib/permissions";
import Pagination from "@/components/Pagination";
import StatusBadge from "@/components/order/StatusBadge";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate, formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

const STATUSES = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string; delivery?: string }> }) {
  const user = await requireTeam();
  if (!can(user, "ORDERS") && !can(user, "DELIVERY")) redirect("/admin");
  const sp = await searchParams;
  const { t, locale } = await getDictionary();
  const status = STATUSES.find((s) => s === sp.status);
  const q = (sp.q ?? "").trim();
  const page = Math.max(1, Number(sp.page) || 1);
  const DSTAGES = ["UNASSIGNED", "OPEN", "AWAITING_COURIER", "AWAITING_CUSTOMER", "ASSIGNED", "PICKED_UP", "DELIVERED", "FAILED"] as const;
  const delivery = DSTAGES.find((d) => d === sp.delivery);
  const where: Prisma.OrderWhereInput = {
    ...(status ? { status } : {}),
    ...(delivery ? { deliveryStage: delivery } : {}),
    ...(q ? { OR: [{ number: { contains: q, mode: "insensitive" as const } }, { phone: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }, { fullName: { contains: q, mode: "insensitive" as const } }] } : {}),
  };
  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, take: 30, skip: (page - 1) * 30, include: { _count: { select: { items: true } } } }),
  ]);
  const href = (p: number) => `/admin/orders?${new URLSearchParams({ ...(status ? { status } : {}), ...(q ? { q } : {}), page: String(p) })}`;

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold mb-4">{t.dashboard.orders}</h1>
      <div className="flex flex-wrap gap-2 mb-4">
        <Link href="/admin/orders" className={cn("chip", !status ? "bg-ink text-white border-ink" : "border-line bg-white")}>{t.dashboard.filterAll}</Link>
        {STATUSES.map((s) => (
          <Link key={s} href={`/admin/orders?status=${s}`} className={cn("chip", status === s ? "bg-ink text-white border-ink" : "border-line bg-white")}>
            {t.order.statuses[s]}
          </Link>
        ))}
        {(["OPEN", "AWAITING_CUSTOMER", "FAILED"] as const).map((d) => (
          <Link key={d} href={`/admin/orders?delivery=${d}`} className={cn("chip", delivery === d ? "bg-solder text-white border-solder" : "border-line bg-white")}>
            {t.delivery.stages[d]}
          </Link>
        ))}
        <form className="ms-auto" action="/admin/orders">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" type="search" aria-label={t.common.search} defaultValue={q} placeholder={t.common.search} className="field h-9 text-sm w-56" />
        </form>
      </div>
      <div className="panel overflow-x-auto">
        <table className="w-full text-[15px]">
          <thead className="text-sm text-ink-mute">
            <tr className="border-b border-line">
              <th className="p-3 text-start font-medium">{t.order.number}</th>
              <th className="p-3 text-start font-medium">{t.dashboard.customer}</th>
              <th className="p-3 text-start font-medium">{t.common.date}</th>
              <th className="p-3 text-start font-medium">{t.order.payment}</th>
              <th className="p-3 text-start font-medium">{t.common.status}</th>
              <th className="p-3 text-start font-medium">{t.delivery.title}</th>
              <th className="p-3 text-start font-medium">{t.common.total}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-paper">
                <td className="p-3"><Link href={`/admin/orders/${o.id}`} className="link font-medium" dir="ltr">{o.number}</Link></td>
                <td className="p-3"><p>{o.fullName}</p><p className="text-xs text-ink-mute" dir="ltr">{o.phone}</p></td>
                <td className="p-3 text-sm whitespace-nowrap">{formatDate(o.createdAt, locale, true)}</td>
                <td className="p-3 text-sm">{t.order.payments[o.paymentMethod]}</td>
                <td className="p-3"><StatusBadge status={o.status} t={t} /></td>
                <td className="p-3 text-sm text-ink-soft">{t.delivery.stages[o.deliveryStage]}</td>
                <td className="p-3 font-medium whitespace-nowrap">{formatPrice(o.total, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && <p className="p-8 text-center text-ink-soft">{t.dashboard.noData}</p>}
      </div>
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / 30))} hrefFor={href} t={t} />
    </div>
  );
}
