import { withdrawOffer } from "@/app/actions/delivery";
import OfferForm from "@/components/courier/OfferForm";
import ActionButton from "@/components/dashboard/ActionButton";
import StatCard from "@/components/dashboard/StatCard";
import { requireApprovedCourier } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { governorateLabel } from "@/lib/governorates";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate, formatPrice } from "@/lib/money";

export default async function CourierHome() {
  const { user, courier } = await requireApprovedCourier();
  const { t, locale } = await getDictionary();
  const areas = Array.isArray(courier.governorates) ? (courier.governorates as string[]) : [];
  const [open, delivered, active] = await Promise.all([
    prisma.order.findMany({
      where: { deliveryStage: "OPEN", governorate: { in: areas }, status: { notIn: ["CANCELLED", "DELIVERED"] } },
      orderBy: { createdAt: "asc" },
      take: 50,
      select: {
        id: true, number: true, governorate: true, city: true, createdAt: true, total: true, paymentMethod: true,
        _count: { select: { items: true } },
        offers: { where: { courierId: user.id }, select: { price: true, status: true } },
      },
    }),
    prisma.order.aggregate({ where: { courierId: user.id, deliveryStage: "DELIVERED" }, _sum: { courierFee: true }, _count: true }),
    prisma.order.count({ where: { courierId: user.id, deliveryStage: { in: ["AWAITING_COURIER", "ASSIGNED", "PICKED_UP"] } } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 xl:grid-cols-3 gap-3">
        <StatCard label={t.courier.earnings} value={formatPrice(delivered._sum.courierFee ?? 0, locale)} />
        <StatCard label={t.courier.delivered} value={delivered._count} href="/courier/deliveries" />
        <StatCard label={t.courier.active} value={active} href="/courier/deliveries" tone={active ? "alert" : "plain"} />
      </div>
      <section>
        <h1 className="font-display text-2xl font-semibold">{t.courier.available}</h1>
        <p className="text-ink-soft text-sm mt-1 mb-4">{t.courier.availableText}</p>
        {open.length === 0 ? (
          <p className="panel p-8 text-center text-ink-soft">{t.courier.noAvailable}</p>
        ) : (
          <ul className="space-y-3">
            {open.map((o) => {
              const mine = o.offers[0];
              return (
                <li key={o.id} className="panel p-4">
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                    <span className="font-medium" dir="ltr">{o.number}</span>
                    <span className="text-sm">{o.city} · {governorateLabel(o.governorate, t.governorates)}</span>
                    <span className="text-sm text-ink-mute">{fmt(t.courier.itemsCount, { count: o._count.items })}</span>
                    <span className="text-sm text-ink-mute">
                      {o.paymentMethod === "COD" ? `${t.courier.collect}: ${formatPrice(o.total, locale)}` : t.courier.paidOnline}
                    </span>
                    <span className="ms-auto text-xs text-ink-mute">{formatDate(o.createdAt, locale, true)}</span>
                  </div>
                  {mine && mine.status === "PENDING" && (
                    <div className="mt-2 flex items-center gap-3 text-sm">
                      <span className="badge bg-copper-tint text-[#8a560f]">{fmt(t.courier.yourOffer, { price: formatPrice(mine.price, locale) })}</span>
                      <ActionButton action={withdrawOffer.bind(null, o.id)} className="text-sale">{t.courier.withdraw}</ActionButton>
                    </div>
                  )}
                  <div className="mt-3">
                    <OfferForm orderId={o.id} current={mine?.status === "PENDING" ? mine.price : undefined} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
