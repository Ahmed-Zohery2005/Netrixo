import { LuMapPin, LuPhone } from "react-icons/lu";
import { respondToAssignment, updateDelivery } from "@/app/actions/delivery";
import ActionButton from "@/components/dashboard/ActionButton";
import { requireApprovedCourier } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { governorateLabel } from "@/lib/governorates";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate, formatPrice } from "@/lib/money";
import { readiness } from "@/lib/order-logic";
import { getSettings } from "@/lib/settings";

export default async function CourierDeliveries() {
  const { user } = await requireApprovedCourier();
  const [{ t, locale }, settings] = await Promise.all([getDictionary(), getSettings()]);
  const x = t.x;
  const orders = await prisma.order.findMany({
    where: { courierId: user.id, deliveryStage: { not: "AWAITING_CUSTOMER" } },
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: {
      items: {
        select: { title: true, quantity: true, status: true, sellerId: true, seller: { select: { storeName: true, phone: true, pickupAddress: true, city: true } } },
      },
    },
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
            const ready = readiness(o.items);
            const live = o.items.filter((i) => i.status !== "CANCELLED");
            const groups = new Map<string, { name: string; phone: string; address: string; items: typeof live }>();
            for (const i of live) {
              const key = i.sellerId ?? "store";
              const g = groups.get(key) ?? {
                name: i.seller?.storeName ?? x.orderx.warehouse,
                phone: i.seller?.phone ?? settings.supportPhone,
                address: i.seller ? [i.seller.pickupAddress, i.seller.city].filter(Boolean).join(locale === "ar" ? "، " : ", ") : settings.warehouseAddress,
                items: [],
              };
              g.items.push(i);
              groups.set(key, g);
            }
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
                    <p className="text-xs text-ink-mute">{x.orderx.pickups}</p>
                    <ul className="mt-1 space-y-2">
                      {[...groups.values()].map((g) => (
                        <li key={g.name} className="rounded-[10px] border border-line p-2.5">
                          <p className="font-medium">{g.name}</p>
                          {showContact && (
                            <>
                              {g.address && <p className="text-sm text-ink-soft">{g.address}</p>}
                              <a href={`tel:${g.phone}`} className="text-sm link" dir="ltr">{g.phone}</a>
                            </>
                          )}
                          <ul className="mt-1 text-sm text-ink-soft">
                            {g.items.map((i, idx) => (
                              <li key={idx} className="flex justify-between gap-2">
                                <span>{i.quantity} × {i.title}</span>
                                <span className={i.status === "READY" ? "text-ok" : "text-ink-mute"}>{x.orderx.itemStatuses[i.status]}</span>
                              </li>
                            ))}
                          </ul>
                        </li>
                      ))}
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
                      {o.paymentMethod === "COD" && o.paymentStatus !== "PAID" ? fmt(x.courier2.collect, { amount: formatPrice(o.total, locale) }) : x.courier2.prepaid}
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
                    {o.deliveryStage === "ASSIGNED" && !ready.allReady && <p className="w-full text-sm text-copper-dark">{x.orderx.notReady}</p>}
                    {o.deliveryStage === "ASSIGNED" && ready.allReady && (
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
