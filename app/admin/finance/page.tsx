import Link from "next/link";
import { markRemitted } from "@/app/actions/orders";
import { recordPayout } from "@/app/actions/store-admin";
import ActionButton from "@/components/dashboard/ActionButton";
import ActionForm from "@/components/dashboard/ActionForm";
import StatCard from "@/components/dashboard/StatCard";
import { requireTeam } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { courierBalance, sellerBalance, storeSummary } from "@/lib/finance";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate, formatPrice } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

const METHODS = ["INSTAPAY", "WALLET", "BANK", "CASH"] as const;

function PayForm({ target, targetId, max, label }: { target: "SELLER" | "COURIER"; targetId: string; max: number; label: { amount: string; method: string; reference: string; record: string; saved: string; methods: Record<string, string> } }) {
  return (
    <ActionForm action={recordPayout} success={label.saved} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="target" value={target} />
      <input type="hidden" name="targetId" value={targetId} />
      <input name="amount" type="number" min={1} max={max} defaultValue={max} aria-label={label.amount} className="field h-9 w-28" required />
      <select name="method" aria-label={label.method} className="field h-9 w-36">
        {METHODS.map((m) => <option key={m} value={m}>{label.methods[m]}</option>)}
      </select>
      <input name="reference" placeholder={label.reference} aria-label={label.reference} className="field h-9 w-40" maxLength={80} />
      <button className="btn-primary btn-sm">{label.record}</button>
    </ActionForm>
  );
}

export default async function AdminFinance({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  await requireTeam("FINANCE");
  const { t, locale } = await getDictionary();
  const f = t.x.finance;
  const sp = await searchParams;
  const all = sp.period === "all";
  const since = all ? null : new Date(Date.now() - 30 * 86_400_000);
  const p = (n: number) => formatPrice(n, locale);

  const [summary, settings, sellers, couriers, cashOrders, payouts] = await Promise.all([
    storeSummary(since),
    getSettings(),
    prisma.seller.findMany({ where: { status: { in: ["APPROVED", "SUSPENDED"] } }, select: { id: true, storeName: true, payoutMethod: true, payoutDetails: true, commissionRate: true } }),
    prisma.courier.findMany({ where: { status: "APPROVED" }, select: { userId: true, phone: true, payoutDetails: true, user: { select: { name: true } } } }),
    prisma.order.findMany({
      where: { status: "DELIVERED", paymentMethod: "COD", cashRemitted: false },
      orderBy: { deliveredAt: "asc" },
      take: 100,
      select: { id: true, number: true, total: true, deliveredAt: true, courier: { select: { name: true } } },
    }),
    prisma.payout.findMany({ orderBy: { createdAt: "desc" }, take: 30, include: { seller: { select: { storeName: true } }, courier: { select: { name: true } } } }),
  ]);
  const sellerRows = (await Promise.all(sellers.map(async (s) => ({ ...s, bal: await sellerBalance(s.id) })))).filter((s) => s.bal.earned > 0 || s.bal.pending > 0);
  const courierRows = (await Promise.all(couriers.map(async (c) => ({ ...c, bal: await courierBalance(c.userId) })))).filter((c) => c.bal.earned > 0);
  const label = { amount: f.amount, method: f.method, reference: f.reference, record: f.record, saved: f.saved, methods: f.methods };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold">{f.title}</h1>
        <div className="flex gap-1 rounded-[10px] bg-paper p-1 text-sm">
          <Link href="/admin/finance" className={cn("px-3 py-1.5 rounded-md", !all && "bg-white shadow-sm font-medium")}>{f.last30}</Link>
          <Link href="/admin/finance?period=all" className={cn("px-3 py-1.5 rounded-md", all && "bg-white shadow-sm font-medium")}>{f.allTime}</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label={f.sales} value={p(summary.sales)} />
        <StatCard label={f.commissions} value={p(summary.commissions)} />
        <StatCard label={f.ownSales} value={p(summary.ownSales)} />
        <StatCard label={f.net} value={p(summary.net)} />
        <StatCard label={f.shippingIn} value={p(summary.shippingIn)} />
        <StatCard label={f.courierCost} value={p(summary.courierCost)} />
        <StatCard label={f.discounts} value={p(summary.discounts)} />
        <StatCard label={f.refunds} value={p(summary.refunds)} />
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        <StatCard label={`${f.cashWithCouriers} (${summary.cashOrders})`} value={p(summary.cashWithCouriers)} tone={summary.cashWithCouriers > 0 ? "alert" : "plain"} />
        <StatCard label={f.sellersDue} value={p(summary.sellerDue)} />
        <StatCard label={f.couriersDue} value={p(summary.courierDue)} />
      </div>

      <section className="panel">
        <h2 className="font-display text-lg font-medium p-5 pb-3">{f.cashWithCouriers}</h2>
        {cashOrders.length === 0 ? (
          <p className="px-5 pb-5 text-ink-soft">{f.none}</p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {cashOrders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-[15px]">
                <Link href={`/admin/orders/${o.id}`} className="link mono" dir="ltr">{o.number}</Link>
                <span className="text-ink-soft">{o.courier?.name ?? "—"}</span>
                <span className="text-ink-mute text-sm">{o.deliveredAt ? formatDate(o.deliveredAt, locale) : ""}</span>
                <span className="ms-auto font-medium">{p(o.total)}</span>
                <ActionButton action={markRemitted.bind(null, o.id)} success={t.x.orderx.remitted}>{t.x.orderx.markRemitted}</ActionButton>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <div className="p-5 pb-3">
          <h2 className="font-display text-lg font-medium">{f.sellersDue}</h2>
          <p className="text-sm text-ink-mute">{fmt(f.availableAfter, { days: settings.returnWindowDays })}</p>
        </div>
        {sellerRows.length === 0 ? (
          <p className="px-5 pb-5 text-ink-soft">{f.none}</p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {sellerRows.map((s) => (
              <li key={s.id} className="px-5 py-4 space-y-2">
                <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
                  <span className="font-medium">{s.storeName}</span>
                  <span className="text-sm text-ink-soft">{f.earned}: {p(s.bal.earned)}</span>
                  <span className="text-sm text-ink-soft">{f.pending}: {p(s.bal.pending)}</span>
                  <span className="text-sm text-ink-soft">{f.paid}: {p(s.bal.paid)}</span>
                  <span className="text-sm font-semibold text-brand">{f.available}: {p(s.bal.available)}</span>
                </div>
                {s.payoutDetails && <p className="text-sm text-ink-mute">{s.payoutMethod ? `${f.methods[s.payoutMethod as keyof typeof f.methods] ?? s.payoutMethod}: ` : ""}<span dir="ltr">{s.payoutDetails}</span></p>}
                {s.bal.available > 0 && <PayForm target="SELLER" targetId={s.id} max={s.bal.available} label={label} />}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <h2 className="font-display text-lg font-medium p-5 pb-3">{f.couriersDue}</h2>
        {courierRows.length === 0 ? (
          <p className="px-5 pb-5 text-ink-soft">{f.none}</p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {courierRows.map((c) => (
              <li key={c.userId} className="px-5 py-4 space-y-2">
                <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
                  <span className="font-medium">{c.user.name}</span>
                  <span className="text-sm text-ink-soft" dir="ltr">{c.phone}</span>
                  <span className="text-sm text-ink-soft">{f.deliveries}: {c.bal.deliveries}</span>
                  <span className="text-sm text-ink-soft">{f.earned}: {p(c.bal.earned)}</span>
                  <span className="text-sm text-ink-soft">{f.paid}: {p(c.bal.paid)}</span>
                  <span className="text-sm font-semibold text-brand">{f.available}: {p(c.bal.available)}</span>
                </div>
                {c.payoutDetails && <p className="text-sm text-ink-mute" dir="ltr">{c.payoutDetails}</p>}
                {c.bal.available > 0 && <PayForm target="COURIER" targetId={c.userId} max={c.bal.available} label={label} />}
              </li>
            ))}
          </ul>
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
                  <td className="p-3">{x.target === "SELLER" ? x.seller?.storeName : x.courier?.name} <span className="text-xs text-ink-mute">({x.target === "SELLER" ? f.seller : f.courier})</span></td>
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
