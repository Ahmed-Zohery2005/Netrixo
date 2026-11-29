import { governorateLabel } from "@/lib/governorates";
import StatusBadge from "@/components/order/StatusBadge";
import { requireApprovedSeller } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate, formatPrice } from "@/lib/money";

export default async function SellerOrders() {
  const { seller } = await requireApprovedSeller();
  const { t, locale } = await getDictionary();
  const orders = await prisma.order.findMany({
    where: { items: { some: { sellerId: seller.id } } },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { items: { where: { sellerId: seller.id } } },
  });

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold mb-5">{t.dashboard.orders}</h1>
      {orders.length === 0 ? (
        <p className="panel p-10 text-center text-ink-soft">{t.dashboard.noData}</p>
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => {
            const sum = o.items.reduce((s, i) => s + i.price * i.quantity, 0);
            return (
              <li key={o.id} className="panel">
                <div className="flex flex-wrap items-center gap-3 p-4 border-b border-line">
                  <p className="font-medium" dir="ltr">{o.number}</p>
                  <p className="text-sm text-ink-mute">{formatDate(o.createdAt, locale, true)}</p>
                  <StatusBadge status={o.status} t={t} className="ms-auto" />
                </div>
                <div className="grid md:grid-cols-[1fr_260px]">
                  <div className="p-4">
                    <p className="text-sm text-ink-mute mb-2">{t.dashboard.yourItems}</p>
                    <ul className="space-y-2">
                      {o.items.map((i) => (
                        <li key={i.id} className="flex items-center gap-3">
                          <img src={i.image} alt="" className="h-10 w-10 rounded-lg object-cover border border-line" />
                          <span className="flex-1 text-[15px]">{i.title}</span>
                          <span className="text-sm text-ink-mute">{i.quantity} × {formatPrice(i.price, locale)}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 font-display font-medium">{t.common.total}: {formatPrice(sum, locale)}</p>
                  </div>
                  <div className="p-4 md:border-s border-t md:border-t-0 border-line text-sm text-ink-soft">
                    <p className="font-medium text-ink">{o.fullName}</p>
                    <p>{o.city}{locale === "ar" ? "، " : ", "}{governorateLabel(o.governorate, t.governorates)}</p>
                    <p className="mt-1 text-ink-mute">{t.order.payments[o.paymentMethod]}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
