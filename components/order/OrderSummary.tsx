import Link from "next/link";
import type { ReactNode } from "react";
import { governorateLabel } from "@/lib/governorates";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import type { Locale } from "@/lib/i18n/config";
import { formatDate, formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";
import StatusBadge from "./StatusBadge";

type ItemView = {
  id: string;
  title: string;
  image: string;
  price: number;
  quantity: number;
  status?: "PENDING" | "PREPARING" | "READY" | "CANCELLED";
  returnedQty?: number;
  condition?: "NEW" | "USED";
  product: { slug: string } | null;
};

type OrderView = {
  number: string;
  createdAt: Date;
  status: "PENDING" | "CONFIRMED" | "SHIPPED" | "DELIVERED" | "CANCELLED";
  paymentMethod: "COD" | "INSTAPAY" | "WALLET";
  paymentStatus?: "UNPAID" | "PENDING_REVIEW" | "PAID" | "REFUNDED";
  paymentRef?: string | null;
  fullName: string;
  phone: string;
  email: string;
  governorate: string;
  city: string;
  address: string;
  notes: string | null;
  subtotal: number;
  discount?: number;
  couponCode?: string | null;
  shipping: number;
  total: number;
  refunded?: number;
  cancelReason?: string | null;
  items: ItemView[];
};

const ITEM_TONE: Record<string, string> = {
  PENDING: "bg-line/60 text-ink-soft",
  PREPARING: "bg-copper-tint text-copper-dark",
  READY: "bg-brand-tint text-brand",
  CANCELLED: "bg-sale/10 text-sale",
};

export default function OrderSummary({
  order,
  t,
  locale,
  itemExtra,
  asideExtra,
}: {
  order: OrderView;
  t: Dictionary;
  locale: Locale;
  itemExtra?: (item: ItemView) => ReactNode;
  asideExtra?: ReactNode;
}) {
  const x = t.x;
  const showItemStatus = order.status !== "DELIVERED" && order.status !== "CANCELLED";
  return (
    <div className="grid lg:grid-cols-[1fr_340px] gap-6 items-start">
      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 border-b border-line">
          <div>
            <p className="text-sm text-ink-mute">{t.order.number}</p>
            <p className="font-semibold text-lg mono" dir="ltr">{order.number}</p>
          </div>
          <div className="text-end">
            <p className="text-sm text-ink-mute">{t.order.placedOn}</p>
            <p className="font-medium">{formatDate(order.createdAt, locale, true)}</p>
          </div>
          <StatusBadge status={order.status} t={t} />
        </div>
        {order.status === "CANCELLED" && order.cancelReason && <p className="px-5 pt-4 text-sm text-sale">{order.cancelReason}</p>}
        <ul className="divide-y divide-line">
          {order.items.map((i) => (
            <li key={i.id} className={cn("flex gap-4 p-4", i.status === "CANCELLED" && "opacity-60")}>
              <img src={i.image} alt="" className="h-16 w-16 rounded-lg object-cover border border-line" />
              <div className="flex-1 min-w-0">
                {i.product ? (
                  <Link href={`/product/${i.product.slug}`} className="font-medium leading-snug hover:text-brand line-clamp-2">{i.title}</Link>
                ) : (
                  <p className="font-medium leading-snug line-clamp-2">{i.title}</p>
                )}
                <p className="text-sm text-ink-mute mt-0.5">{i.quantity} × {formatPrice(i.price, locale)}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {i.condition === "USED" && <span className="badge text-[12px] px-2 py-0.5 bg-ink text-white">{x.condition.usedBadge}</span>}
                  {i.status && (showItemStatus || i.status === "CANCELLED") && (
                    <span className={cn("badge text-[12px] px-2 py-0.5", ITEM_TONE[i.status])}>{x.orderx.itemStatuses[i.status]}</span>
                  )}
                  {!!i.returnedQty && <span className="badge text-[12px] px-2 py-0.5 bg-line/60 text-ink-soft">{x.returns.statuses.REFUNDED}: {i.returnedQty}</span>}
                </div>
                {itemExtra?.(i)}
              </div>
              <p className="font-medium whitespace-nowrap">{formatPrice(i.price * i.quantity, locale)}</p>
            </li>
          ))}
        </ul>
        <dl className="p-5 border-t border-line space-y-2 text-[15px]">
          <div className="flex justify-between"><dt className="text-ink-soft">{t.cart.subtotal}</dt><dd>{formatPrice(order.subtotal, locale)}</dd></div>
          {!!order.discount && (
            <div className="flex justify-between text-ok">
              <dt>{x.orderx.discount} {order.couponCode && <span className="mono text-sm">({order.couponCode})</span>}</dt>
              <dd>−{formatPrice(order.discount, locale)}</dd>
            </div>
          )}
          <div className="flex justify-between"><dt className="text-ink-soft">{t.cart.shipping}</dt><dd>{order.shipping === 0 ? t.cart.free : formatPrice(order.shipping, locale)}</dd></div>
          <div className="flex justify-between text-lg pt-2"><dt className="font-display font-medium">{t.cart.total}</dt><dd className="font-display font-semibold">{formatPrice(order.total, locale)}</dd></div>
          {!!order.refunded && (
            <div className="flex justify-between text-sm text-ink-soft"><dt>{x.orderx.refunded}</dt><dd>{formatPrice(order.refunded, locale)}</dd></div>
          )}
        </dl>
      </section>
      <aside className="space-y-4">
        <div className="panel p-5">
          <h2 className="font-display font-medium mb-2">{t.order.deliverTo}</h2>
          <p className="font-medium">{order.fullName}</p>
          <p className="text-ink-soft text-[15px] leading-7">
            {order.address}
            <br />
            {order.city}{locale === "ar" ? "، " : ", "}{governorateLabel(order.governorate, t.governorates)}
          </p>
          <p className="text-ink-soft text-[15px] mt-1" dir="ltr">{order.phone}</p>
          <p className="text-ink-soft text-[15px]" dir="ltr">{order.email}</p>
          {order.notes && <p className="mt-2 text-sm text-ink-mute">{order.notes}</p>}
        </div>
        <div className="panel p-5">
          <h2 className="font-display font-medium mb-1">{t.order.payment}</h2>
          <p className="text-ink-soft">{t.order.payments[order.paymentMethod]}</p>
          {order.paymentStatus && (
            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
              <span className={cn("badge px-2 py-0.5", order.paymentStatus === "PAID" ? "bg-ok/10 text-ok" : order.paymentStatus === "PENDING_REVIEW" ? "bg-copper-tint text-copper-dark" : "bg-line/60 text-ink-soft")}>
                {x.payment.statuses[order.paymentStatus]}
              </span>
              {order.paymentRef && <span className="text-ink-mute">{x.payment.reference}: <span className="mono" dir="ltr">{order.paymentRef}</span></span>}
            </p>
          )}
        </div>
        {asideExtra}
      </aside>
    </div>
  );
}
