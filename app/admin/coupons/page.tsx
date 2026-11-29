import { saveCoupon, toggleCoupon } from "@/app/actions/store-admin";
import ActionButton from "@/components/dashboard/ActionButton";
import ActionForm from "@/components/dashboard/ActionForm";
import { requireTeam } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate, formatPrice } from "@/lib/money";

export default async function AdminCoupons() {
  await requireTeam("COUPONS");
  const { t, locale } = await getDictionary();
  const c = t.x.couponsAdmin;
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  const now = new Date();
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold">{c.title}</h1>
      <section className="panel p-5">
        <h2 className="font-display text-lg font-medium mb-4">{c.create}</h2>
        <ActionForm action={saveCoupon} success={c.saved} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="label" htmlFor="c-code">{c.code}</label>
            <input id="c-code" name="code" required pattern="[A-Za-z0-9_\-]{3,30}" placeholder="WELCOME10" dir="ltr" className="field h-10 mono uppercase" />
          </div>
          <div>
            <label className="label" htmlFor="c-type">{c.type}</label>
            <select id="c-type" name="type" className="field h-10" defaultValue="PERCENT">
              <option value="PERCENT">{c.types.PERCENT}</option>
              <option value="FIXED">{c.types.FIXED}</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="c-value">{c.value}</label>
            <input id="c-value" name="value" type="number" min={1} required className="field h-10" />
          </div>
          <div>
            <label className="label" htmlFor="c-min">{c.minSubtotal}</label>
            <input id="c-min" name="minSubtotal" type="number" min={0} className="field h-10" />
          </div>
          <div>
            <label className="label" htmlFor="c-max">{c.maxDiscount}</label>
            <input id="c-max" name="maxDiscount" type="number" min={0} className="field h-10" />
          </div>
          <div>
            <label className="label" htmlFor="c-limit">{c.usageLimit}</label>
            <input id="c-limit" name="usageLimit" type="number" min={0} placeholder={c.unlimited} className="field h-10" />
          </div>
          <div>
            <label className="label" htmlFor="c-per">{c.perUserLimit}</label>
            <input id="c-per" name="perUserLimit" type="number" min={1} max={100} defaultValue={1} required className="field h-10" />
          </div>
          <div>
            <label className="label" htmlFor="c-note">{c.note}</label>
            <input id="c-note" name="note" maxLength={200} className="field h-10" />
          </div>
          <div>
            <label className="label" htmlFor="c-start">{c.startsAt}</label>
            <input id="c-start" name="startsAt" type="datetime-local" className="field h-10" />
          </div>
          <div>
            <label className="label" htmlFor="c-end">{c.endsAt}</label>
            <input id="c-end" name="endsAt" type="datetime-local" className="field h-10" />
          </div>
          <div className="sm:col-span-2 lg:col-span-2 flex items-end">
            <button className="btn-primary h-10">{c.save}</button>
          </div>
        </ActionForm>
      </section>

      <div className="panel overflow-x-auto">
        {coupons.length === 0 ? (
          <p className="p-6 text-ink-soft">{c.empty}</p>
        ) : (
          <table className="w-full text-[15px]">
            <thead className="text-sm text-ink-mute">
              <tr className="border-b border-line">
                <th className="p-3 text-start font-medium">{c.code}</th>
                <th className="p-3 text-start font-medium">{c.value}</th>
                <th className="p-3 text-start font-medium">{c.minSubtotal}</th>
                <th className="p-3 text-start font-medium">{c.used}</th>
                <th className="p-3 text-start font-medium">{c.endsAt}</th>
                <th className="p-3 text-start font-medium">{t.common.status}</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {coupons.map((k) => {
                const expired = !!k.endsAt && k.endsAt < now;
                return (
                  <tr key={k.id}>
                    <td className="p-3">
                      <span className="mono font-medium" dir="ltr">{k.code}</span>
                      {k.note && <span className="block text-xs text-ink-mute">{k.note}</span>}
                    </td>
                    <td className="p-3">
                      {k.type === "PERCENT" ? `${k.value}%` : formatPrice(k.value, locale)}
                      {k.maxDiscount != null && <span className="block text-xs text-ink-mute">≤ {formatPrice(k.maxDiscount, locale)}</span>}
                    </td>
                    <td className="p-3">{k.minSubtotal ? formatPrice(k.minSubtotal, locale) : "—"}</td>
                    <td className="p-3">{k.usedCount}{k.usageLimit != null ? ` / ${k.usageLimit}` : ""}</td>
                    <td className="p-3 text-sm">{k.endsAt ? formatDate(k.endsAt, locale) : "—"}</td>
                    <td className="p-3 text-sm">
                      {k.active && !expired ? <span className="badge bg-ok/10 text-ok">{c.active}</span> : <span className="badge bg-line/60 text-ink-soft">{expired ? t.x.coupon.expired : c.disable}</span>}
                    </td>
                    <td className="p-3 text-end">
                      <ActionButton action={toggleCoupon.bind(null, k.id)}>{k.active ? c.disable : c.enable}</ActionButton>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
