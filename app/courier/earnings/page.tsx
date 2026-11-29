import { updateCourierPayout } from "@/app/actions/delivery";
import ActionButton from "@/components/dashboard/ActionButton";
import StatCard from "@/components/dashboard/StatCard";
import { requireApprovedCourier } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { courierBalance } from "@/lib/finance";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate, formatPrice } from "@/lib/money";

export default async function CourierEarnings() {
  const { user, courier } = await requireApprovedCourier();
  const [{ t, locale }, bal, payouts, cash] = await Promise.all([
    getDictionary(),
    courierBalance(user.id),
    prisma.payout.findMany({ where: { courierId: user.id, target: "COURIER" }, orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.order.aggregate({ where: { courierId: user.id, status: "DELIVERED", paymentMethod: "COD", cashRemitted: false }, _sum: { total: true }, _count: true }),
  ]);
  const f = t.x.finance;
  const p = (n: number) => formatPrice(n, locale);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold">{f.courierTitle}</h1>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label={f.deliveries} value={bal.deliveries} />
        <StatCard label={f.feeEarned} value={p(bal.earned)} />
        <StatCard label={f.paid} value={p(bal.paid)} />
        <StatCard label={f.available} value={p(bal.available)} tone={bal.available > 0 ? "alert" : "plain"} />
      </div>
      {(cash._sum.total ?? 0) > 0 && (
        <p className="panel p-4 border-copper/40 bg-copper-tint/60">
          {f.cashWithCouriers}: <span className="font-semibold">{p(cash._sum.total ?? 0)}</span> ({cash._count})
        </p>
      )}
      <section className="panel p-5">
        <h2 className="font-display text-lg font-medium mb-2">{t.x.courier2.payoutDetails}</h2>
        <p className="text-[15px] text-ink-soft mb-3" dir="ltr">{courier.payoutDetails || "—"}</p>
        <ActionButton action={async (v) => { "use server"; return updateCourierPayout(v ?? ""); }} prompt={t.x.courier2.payoutDetails} success={t.common.save}>
          {t.x.addresses.edit}
        </ActionButton>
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
