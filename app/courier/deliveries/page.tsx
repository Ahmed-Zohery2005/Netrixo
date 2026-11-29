import { LuMapPin, LuPhone } from "react-icons/lu";
import { respondToAssignment, updateDelivery } from "@/app/actions/delivery";
import ActionButton from "@/components/dashboard/ActionButton";
import { requireApprovedCourier } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { governorateLabel } from "@/lib/governorates";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate, formatPrice } from "@/lib/money";

export default async function CourierDeliveries() {
  const { user } = await requireApprovedCourier();
  const { t, locale } = await getDictionary();
  const orders = await prisma.order.findMany({
    where: { courierId: user.id, deliveryStage: { not: "AWAITING_CUSTOMER" } },
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: { items: { select: { title: true, quantity: true } } },
  });
  const activeStages = ["AWAITING_COURIER", "ASSIGNED", "PICKED_UP"];

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold mb-4">{t.courier.mine}</h1>
      {orders.length === 0 ? (
        <p className="panel p-8 text-center text-ink-soft">{t.courier.noMine}</p>
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => {
            const showContact = ["ASSIGNED", "PICKED_UP"].includes(o.deliveryStage);
            const active = activeStages.includes(o.deliveryStage) && o.status !== "CANCELLED";
            return (
              <li key={o.id} className={`panel p-4 ${active ? "" : "opacity-75"}`}>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="font-medium" dir="ltr">{o.number}</span>
                  <span className="badge bg-solder/10 text-solder">{o.status === "CANCELLED" ? t.order.statuses.CANCELLED : t.delivery.stages[o.deliveryStage]}</span>
                  <span className="text-sm text-ink-mute">{t.courier.yourFee}: {formatPrice(o.courierFee ?? 0, locale)}</span>
                  <span className="ms-auto text-xs text-ink-mute">{formatDate(o.updatedAt, locale, true)}</span>
                </div>
                <div className="mt-3 grid md:grid-cols-2 gap-3 text-[15px]">
                  <div>
                    <p className="text-xs text-ink-mute">{t.courier.pickup}</p>
                    <p>{t.courier.pickupText}</p>
                    <ul className="mt-2 text-sm text-ink-soft list-disc ps-5">
                      {o.items.map((i, idx) => <li key={idx}>{i.quantity} × {i.title}</li>)}
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs text-ink-mute">{t.courier.dropoff}</p>
                    {showContact ? (
                      <>
                        <p className="font-medium">{o.fullName}</p>
                        <p className="inline-flex items-start gap-1"><LuMapPin className="h-4 w-4 mt-1 shrink-0" /> {[o.address, o.city, governorateLabel(o.governorate, t.governorates)].join(locale === "ar" ? "، " : ", ")}</p>
                        <a href={`tel:${o.phone}`} className="link inline-flex items-center gap-1" dir="ltr"><LuPhone className="h-4 w-4" /> {o.phone}</a>
                        {o.notes && <p className="text-sm text-ink-mute mt-1">{o.notes}</p>}
                      </>
                    ) : (
                      <p>{o.city} · {governorateLabel(o.governorate, t.governorates)}</p>
                    )}
                    <p className="mt-2 text-sm font-medium">
                      {o.paymentMethod === "COD" ? `${t.courier.collect}: ${formatPrice(o.total, locale)}` : t.courier.paidOnline}
                    </p>
                  </div>
                </div>
                {active && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {o.deliveryStage === "AWAITING_COURIER" && (
                      <>
                        <ActionButton action={respondToAssignment.bind(null, o.id, true)} success={t.courier.updated} className="btn-primary btn-sm">{t.courier.accept}</ActionButton>
                        <ActionButton action={respondToAssignment.bind(null, o.id, false)} confirm={t.courier.decline + "?"} className="text-sale">{t.courier.decline}</ActionButton>
                      </>
                    )}
                    {o.deliveryStage === "ASSIGNED" && (
                      <ActionButton action={updateDelivery.bind(null, o.id, "PICKED_UP", undefined)} success={t.courier.updated} className="btn-primary btn-sm">{t.courier.markPicked}</ActionButton>
                    )}
                    {o.deliveryStage === "PICKED_UP" && (
                      <ActionButton action={updateDelivery.bind(null, o.id, "DELIVERED", undefined)} confirm={t.courier.markDelivered + "?"} success={t.courier.updated} className="btn-primary btn-sm">{t.courier.markDelivered}</ActionButton>
                    )}
                    {(o.deliveryStage === "ASSIGNED" || o.deliveryStage === "PICKED_UP") && (
                      <ActionButton action={async (reason) => { "use server"; return updateDelivery(o.id, "FAILED", reason); }} prompt={t.courier.failReason} className="text-sale">{t.courier.markFailed}</ActionButton>
                    )}
                  </div>
                )}
                {!active && o.deliveryStage === "DELIVERED" && <p className="mt-2 text-sm text-ok">{fmt(t.courier.yourOffer, { price: formatPrice(o.courierFee ?? 0, locale) })}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
