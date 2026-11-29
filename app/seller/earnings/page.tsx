import StatCard from "@/components/dashboard/StatCard";
import { requireApprovedSeller } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sellerBalance } from "@/lib/finance";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate, formatPrice } from "@/lib/money";
import { lineSplit } from "@/lib/order-logic";
import { getSettings } from "@/lib/settings";

export default async function SellerEarnings() {
  const { seller } = await requireApprovedSeller();
  const [{ t, locale }, bal, settings, payouts, delivered] = await Promise.all([
    getDictionary(),
    sellerBalance(seller.id),
    getSettings(),
    prisma.payout.findMany({ where: { sellerId: seller.id, target: "SELLER" }, orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.orderItem.findMany({
      where: { sellerId: seller.id, order: { status: "DELIVERED" } },
      orderBy: { order: { deliveredAt: "desc" } },
      take: 50,
      include: { order: { select: { number: true, deliveredAt: true } } },
    }),
  ]);
  const f = t.x.finance;
  const p = (n: number) => formatPrice(n, locale);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">{f.sellerTitle}</h1>
        <p className="text-sm text-ink-mute mt-1">{fmt(f.availableAfter, { days: settings.returnWindowDays })} · {t.x.seller2.commission}: {seller.commissionRate}%</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label={f.earned} value={p(bal.earned)} />
        <StatCard label={f.pending} value={p(bal.pending)} />
        <StatCard label={f.paid} value={p(bal.paid)} />
        <StatCard label={f.available} value={p(bal.available)} tone={bal.available > 0 ? "alert" : "plain"} />
      </div>
      <section className="panel overflow-x-auto">
        <h2 className="font-display text-lg font-medium p-5 pb-3">{t.dashboard.orders}</h2>
        {delivered.length === 0 ? (
          <p className="px-5 pb-5 text-ink-soft">{f.none}</p>
        ) : (
          <table className="w-full text-[15px] border-t border-line">
            <tbody className="divide-y divide-line">
              {delivered.map((i) => {
                const s = lineSplit(i);
                return (
                  <tr key={i.id}>
                    <td className="p-3 mono text-sm" dir="ltr">{i.order.number}</td>
                    <td className="p-3">{i.title} <span className="text-ink-mute text-sm">× {i.quantity - i.returnedQty}</span></td>
                    <td className="p-3 text-sm text-ink-mute">{i.order.deliveredAt ? formatDate(i.order.deliveredAt, locale) : ""}</td>
                    <td className="p-3 text-sm text-ink-soft">{p(s.gross)} − {p(s.commission)}</td>
                    <td className="p-3 text-end font-medium">{p(s.net)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
      <section className="panel overflow-x-auto">
        <h2 className="font-display text-lg font-medium p-5 pb-3">{f.history}</h2>
        {payouts.length === 0 ? (
          <p className="px-5 pb-5 text-ink-soft">{f.none}</p>
        ) : (
          <table className="w-full text-[15px] border-t border-line">
            <tbody className="divide-y divide-line">
              {payouts.map((x) => (
                <tr key={x.id}>
                  <td className="p-3 text-sm">{formatDate(x.createdAt, locale, true)}</td>
                  <td className="p-3 text-sm">{f.methods[x.method as keyof typeof f.methods] ?? x.method} {x.reference && <span className="mono text-ink-mute" dir="ltr">{x.reference}</span>}</td>
                  <td className="p-3 text-end font-medium">{p(x.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
