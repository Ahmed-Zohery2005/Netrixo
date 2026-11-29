import { LuPhone } from "react-icons/lu";
import { closeOffers, openForOffers, rejectOffer, unassignCourier } from "@/app/actions/delivery";
import ActionButton from "@/components/dashboard/ActionButton";
import { prisma } from "@/lib/db";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import type { Locale } from "@/lib/i18n/config";
import { formatDate, formatPrice } from "@/lib/money";
import { ApproveOfferForm, AssignCourierForm } from "./DeliveryForms";

type Order = {
  id: string;
  status: string;
  deliveryStage: keyof Dictionary["delivery"]["stages"];
  governorate: string;
  shipping: number;
  courierFee: number | null;
  proposedShipping: number | null;
  courier: { name: string; courier: { phone: string } | null } | null;
};

export default async function DeliveryPanel({ order, t, locale }: { order: Order; t: Dictionary; locale: Locale }) {
  const [offers, couriers] = await Promise.all([
    prisma.deliveryOffer.findMany({ where: { orderId: order.id }, orderBy: [{ status: "asc" }, { price: "asc" }], include: { courier: { select: { name: true, courier: true } } } }),
    prisma.courier.findMany({ where: { status: "APPROVED" }, include: { user: { select: { name: true } } }, orderBy: [{ inHouse: "desc" }, { createdAt: "asc" }] }),
  ]);
  const closed = order.status === "CANCELLED" || order.status === "DELIVERED";
  const stage = order.deliveryStage;
  const canAssign = !closed && !["PICKED_UP", "DELIVERED"].includes(stage);

  return (
    <section className="panel">
      <div className="flex flex-wrap items-center gap-3 p-4 border-b border-line">
        <h2 className="font-display font-medium text-lg">{t.delivery.title}</h2>
        <span className="badge bg-solder/10 text-solder text-[13px] px-2.5 py-1">{t.delivery.stages[stage]}</span>
        <div className="ms-auto flex gap-2">
          {!closed && (stage === "UNASSIGNED" || stage === "FAILED") && (
            <ActionButton action={openForOffers.bind(null, order.id)} success={t.delivery.stageUpdated} className="btn-primary btn-sm">{t.delivery.openOffers}</ActionButton>
          )}
          {stage === "OPEN" && <ActionButton action={closeOffers.bind(null, order.id)}>{t.delivery.closeOffers}</ActionButton>}
          {order.courier && !["DELIVERED", "PICKED_UP"].includes(stage) && (
            <ActionButton action={unassignCourier.bind(null, order.id)} confirm={t.dashboard.confirmDelete} className="text-sale">{t.delivery.unassign}</ActionButton>
          )}
        </div>
      </div>

      {order.courier && (
        <div className="p-4 border-b border-line flex flex-wrap gap-x-6 gap-y-1 text-[15px]">
          <span>{t.delivery.courier}: <strong>{order.courier.name}</strong></span>
          {order.courier.courier?.phone && (
            <a href={`tel:${order.courier.courier.phone}`} className="inline-flex items-center gap-1 link" dir="ltr"><LuPhone className="h-4 w-4" /> {order.courier.courier.phone}</a>
          )}
          {order.courierFee != null && <span>{t.delivery.courierFee}: {formatPrice(order.courierFee, locale)}</span>}
          <span>{t.delivery.customerFee}: {formatPrice(order.shipping, locale)}</span>
          {order.proposedShipping != null && <span className="text-copper">→ {formatPrice(order.proposedShipping, locale)}</span>}
        </div>
      )}

      <div className="p-4 border-b border-line">
        <h3 className="font-medium mb-1">{t.delivery.offers}</h3>
        <p className="text-xs text-ink-mute mb-3">{t.delivery.approveHint}</p>
        {offers.length === 0 ? (
          <p className="text-sm text-ink-mute">{t.delivery.noOffers}</p>
        ) : (
          <ul className="divide-y divide-line">
            {offers.map((o) => (
              <li key={o.id} className="py-3 flex flex-wrap items-center gap-3">
                <div className="min-w-[180px] flex-1">
                  <p className="font-medium">
                    {o.courier.name}
                    {o.courier.courier?.inHouse && <span className="badge bg-copper-tint text-[#8a560f] ms-2">{t.delivery.inHouse}</span>}
                  </p>
                  <p className="text-xs text-ink-mute">
                    {o.courier.courier ? t.courier.vehicles[o.courier.courier.vehicle as keyof Dictionary["courier"]["vehicles"]] : ""} · {formatDate(o.createdAt, locale, true)}
                  </p>
                  {o.note && <p className="text-sm text-ink-soft mt-1">{o.note}</p>}
                </div>
                <span className="font-display font-semibold">{formatPrice(o.price, locale)}</span>
                <span className="badge bg-paper border border-line">{t.delivery.offerStatus[o.status]}</span>
                {o.status === "PENDING" && stage === "OPEN" && (
                  <>
                    <ApproveOfferForm offerId={o.id} defaultFee={Math.max(o.price, order.shipping)} />
                    <ActionButton action={rejectOffer.bind(null, o.id)} className="text-sale">{t.delivery.rejectOffer}</ActionButton>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {canAssign && (
        <div className="p-4">
          <h3 className="font-medium">{t.delivery.assignTitle}</h3>
          <p className="text-xs text-ink-mute mb-3">{t.delivery.assignText}</p>
          <AssignCourierForm
            orderId={order.id}
            defaultCustomerFee={order.shipping}
            couriers={couriers.map((c) => ({
              userId: c.userId,
              name: c.user.name,
              inHouse: c.inHouse,
              covers: Array.isArray(c.governorates) && (c.governorates as string[]).includes(order.governorate),
            }))}
          />
        </div>
      )}
    </section>
  );
}
