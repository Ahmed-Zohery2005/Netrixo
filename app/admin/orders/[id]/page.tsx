import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import DeliveryPanel from "@/components/admin/DeliveryPanel";
import WhatsappActions from "@/components/admin/WhatsappActions";
import { siteUrl } from "@/lib/site";
import OrderStatusControl from "@/components/admin/OrderStatusControl";
import ItemFulfilControls from "@/components/dashboard/ItemFulfilControls";
import ActionButton from "@/components/dashboard/ActionButton";
import OrderSummary from "@/components/order/OrderSummary";
import { markRemitted, reviewPayment } from "@/app/actions/orders";
import { governorateLabel } from "@/lib/governorates";
import { readiness } from "@/lib/order-logic";
import { formatPrice } from "@/lib/money";
import { fmt } from "@/lib/i18n/format";
import { getSettings } from "@/lib/settings";
import { requireTeam } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { can } from "@/lib/permissions";

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireTeam();
  const ordersPerm = can(user, "ORDERS");
  const deliveryPerm = can(user, "DELIVERY");
  if (!ordersPerm && !deliveryPerm) redirect("/admin");
  const { id } = await params;
  const { t, locale } = await getDictionary();
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: {
        orderBy: { id: "asc" },
        include: { product: { select: { slug: true } }, seller: { select: { storeName: true, phone: true, pickupAddress: true, city: true, governorate: true } } },
      },
      courier: { select: { name: true, courier: { select: { phone: true } } } },
    },
  });
  if (!order) notFound();
  const settings = await getSettings();
  const x = t.x;
  const ready = readiness(order.items);
  const live = order.status === "PENDING" || order.status === "CONFIRMED";
  const points = new Map<string, { name: string; phone: string; address: string; done: boolean }>();
  for (const i of order.items) {
    if (i.status === "CANCELLED") continue;
    const key = i.sellerId ?? "store";
    const prev = points.get(key);
    const address = i.seller
      ? [i.seller.pickupAddress, i.seller.city, i.seller.governorate ? governorateLabel(i.seller.governorate, t.governorates) : null].filter(Boolean).join(locale === "ar" ? "، " : ", ")
      : settings.warehouseAddress;
    points.set(key, {
      name: i.seller?.storeName ?? x.orderx.warehouse,
      phone: i.seller?.phone ?? settings.supportPhone,
      address,
      done: (prev?.done ?? true) && i.status === "READY",
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/orders" className="text-sm text-ink-mute hover:text-ink">{t.dashboard.orders}</Link>
          <h1 className="font-display text-2xl font-semibold">{t.dashboard.orderDetail}</h1>
        </div>
        {ordersPerm && <OrderStatusControl id={order.id} status={order.status} />}
      </div>
      {ordersPerm && order.paymentMethod !== "COD" && order.status !== "CANCELLED" && (
        <section className={`panel p-4 flex flex-wrap items-center gap-3 ${order.paymentStatus === "PENDING_REVIEW" ? "border-copper/50 bg-copper-tint/60" : ""}`}>
          <span className="font-medium">{x.payment.title}: {x.payment.statuses[order.paymentStatus]}</span>
          {order.paymentRef && <span className="text-sm">{x.payment.reference}: <span className="mono" dir="ltr">{order.paymentRef}</span></span>}
          {order.paymentProof && (
            <a href={order.paymentProof.startsWith("receipt:") ? `/api/receipt/${order.paymentProof.slice(8)}` : order.paymentProof} target="_blank" rel="noopener noreferrer" className="link text-sm">{x.payment.proof}</a>
          )}
          <span className="text-sm text-ink-soft">{t.cart.total}: {formatPrice(order.total, locale)}</span>
          <span className="flex gap-2 ms-auto">
            {order.paymentStatus !== "PAID" && order.paymentStatus !== "REFUNDED" && (
              <ActionButton action={reviewPayment.bind(null, order.id, "PAID")} className="btn-primary btn-sm" success={x.payment.statuses.PAID}>{x.payment.markPaid}</ActionButton>
            )}
            {order.paymentStatus === "PENDING_REVIEW" && (
              <ActionButton action={reviewPayment.bind(null, order.id, "UNPAID")} className="text-sale">{x.payment.rejectRef}</ActionButton>
            )}
            {order.paymentStatus === "PAID" && (
              <ActionButton action={reviewPayment.bind(null, order.id, "REFUNDED")} confirm={x.payment.refund}>{x.payment.refund}</ActionButton>
            )}
          </span>
        </section>
      )}
      {ordersPerm && order.status === "DELIVERED" && order.paymentMethod === "COD" && !order.cashRemitted && can(user, "FINANCE") && (
        <div className="panel p-4 flex items-center justify-between gap-3">
          <span>{fmt(x.courier2.collect, { amount: formatPrice(order.total, locale) })}</span>
          <ActionButton action={markRemitted.bind(null, order.id)} success={x.orderx.remitted}>{x.orderx.markRemitted}</ActionButton>
        </div>
      )}
      {live && points.size > 0 && (
        <section className="panel p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="font-display font-medium">{x.orderx.pickups}</h2>
            <span className={`badge ${ready.allReady ? "bg-ok/10 text-ok" : "bg-copper-tint text-copper-dark"}`}>
              {ready.allReady ? x.orderx.allReady : fmt(x.fulfil.waiting, { count: ready.waiting })}
            </span>
          </div>
          <ul className="grid sm:grid-cols-2 gap-3">
            {[...points.values()].map((pt) => (
              <li key={pt.name} className="rounded-[12px] border border-line p-3 text-[15px]">
                <p className="font-medium flex items-center justify-between gap-2">{pt.name}{pt.done && <span className="text-ok text-sm">✓</span>}</p>
                <p className="text-sm text-ink-soft mt-0.5">{pt.address || "—"}</p>
                <a href={`tel:${pt.phone}`} className="text-sm link" dir="ltr">{pt.phone}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
      {ordersPerm && (
        <WhatsappActions
          order={order}
          t={t}
          locale={locale}
          base={siteUrl()}
          payTarget={order.paymentMethod === "INSTAPAY" ? settings.instapayHandle : settings.walletNumber}
        />
      )}
      {deliveryPerm && <DeliveryPanel order={order} t={t} locale={locale} />}
      <OrderSummary
        order={order}
        t={t}
        locale={locale}
        itemExtra={(i) => (
          <>
            <p className="text-xs text-ink-mute mt-1">{x.orderx.soldBy}: {order.items.find((o) => o.id === i.id)?.seller?.storeName ?? "Netrixo"}</p>
            {ordersPerm && i.status && <ItemFulfilControls id={i.id} status={i.status} orderStatus={order.status} t={t} />}
          </>
        )}
      />
      <a href={`https://wa.me/2${order.phone}`} target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm">WhatsApp · {order.phone}</a>
    </div>
  );
}
