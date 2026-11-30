import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LuCircleCheck, LuMessageCircle, LuPrinter } from "react-icons/lu";
import { CancelOrderButton, ReturnRequestForm } from "@/components/order/CustomerOrderActions";
import PaymentPanel from "@/components/order/PaymentPanel";
import FeeApproval from "@/components/order/FeeApproval";
import OrderSummary from "@/components/order/OrderSummary";
import { getCurrentUser, getFreshUser } from "@/lib/auth";
import { guestOrderNumber } from "@/lib/order-access";
import { waLink } from "@/lib/whatsapp";
import { prisma } from "@/lib/db";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { formatPrice } from "@/lib/money";
import { orderTotal } from "@/lib/order-logic";
import { can } from "@/lib/permissions";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { robots: { index: false } };

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ number: string }>;
  searchParams: Promise<{ placed?: string }>;
}) {
  const { number } = await params;
  const { placed } = await searchParams;
  const [{ t, locale }, user, guest, settings] = await Promise.all([getDictionary(), getCurrentUser(), guestOrderNumber(), getSettings()]);
  const order = await prisma.order.findUnique({
    where: { number },
    include: {
      items: { include: { product: { select: { slug: true } } }, orderBy: { id: "asc" } },
      courier: { select: { name: true, courier: { select: { phone: true } } } },
      returns: { select: { orderItemId: true, status: true } },
    },
  });
  if (!order) notFound();
  const isCustomer = (user && order.userId === user.id) || guest === order.number;
  const staff = user && (user.role === "OWNER" || user.role === "STAFF") ? await getFreshUser() : null;
  const isTeam = !!staff && staff.totpEnabled && can(staff, "ORDERS");
  if (!isCustomer && !isTeam) notFound();

  const x = t.x;
  const totalText = formatPrice(order.total, locale);
  const needsPayment =
    isCustomer && order.status !== "CANCELLED" && order.paymentMethod !== "COD" && (order.paymentStatus === "UNPAID" || order.paymentStatus === "PENDING_REVIEW");
  const payTarget = order.paymentMethod === "INSTAPAY" ? settings.instapayHandle : settings.walletNumber;
  const payWindowOver = !!order.paymentDueAt && order.paymentDueAt.getTime() < Date.now();
  const canCancel = isCustomer && ["PENDING", "CONFIRMED"].includes(order.status) && !["PICKED_UP", "DELIVERED"].includes(order.deliveryStage);
  const windowOpen =
    order.status === "DELIVERED" && !!order.deliveredAt && Date.now() - order.deliveredAt.getTime() <= settings.returnWindowDays * 86_400_000;
  const openReturn = new Map(order.returns.filter((r) => ["REQUESTED", "APPROVED", "RECEIVED"].includes(r.status)).map((r) => [r.orderItemId, r.status]));

  return (
    <div className="container pt-8">
      {placed && (
        <div className="panel p-6 mb-6 flex gap-4 items-start border-ok/30 bg-[#F1FAF5]">
          <LuCircleCheck className="h-8 w-8 text-ok shrink-0" />
          <div>
            <h1 className="font-display text-2xl font-semibold">{t.order.thanksTitle}</h1>
            <p className="mt-1 text-ink-soft">{fmt(t.order.thanksText, { name: order.fullName.split(" ")[0], phone: order.phone })}</p>
            {user && <Link href="/account" className="link text-sm mt-2 inline-block">{t.order.track}</Link>}
          </div>
        </div>
      )}
      {needsPayment && (
        order.paymentStatus === "PENDING_REVIEW" ? (
          <p className="panel p-4 mb-6 text-[15px]">{x.payment.submitted}</p>
        ) : payWindowOver ? (
          <p className="panel p-4 mb-6 text-[15px] border-sale/30 bg-[#FDF1F0]">{x.orderx.payWindowOver}</p>
        ) : (
          <PaymentPanel
            number={order.number}
            method={order.paymentMethod === "INSTAPAY" ? "INSTAPAY" : "WALLET"}
            target={payTarget}
            amount={totalText}
            current={order.paymentRef}
            dueAt={order.paymentDueAt ? order.paymentDueAt.toISOString() : null}
            hasProof={!!order.paymentProof}
          />
        )
      )}
      {order.deliveryStage === "AWAITING_CUSTOMER" && order.proposedShipping != null && isCustomer && (
        <FeeApproval
          number={order.number}
          text={fmt(t.delivery.feeText, {
            fee: formatPrice(order.proposedShipping, locale),
            old: formatPrice(order.shipping, locale),
            total: formatPrice(orderTotal(order.subtotal, order.discount, order.proposedShipping), locale),
          })}
        />
      )}
      {order.status !== "CANCELLED" && order.deliveryStage !== "UNASSIGNED" && (
        <div className="panel p-4 mb-6 flex flex-wrap items-center gap-x-6 gap-y-2">
          <span className="font-display font-medium">{t.delivery.title}:</span>
          <span className="badge bg-brand-tint text-brand text-[13px] px-2.5 py-1">{t.delivery.stages[order.deliveryStage]}</span>
          {order.courier && order.deliveryStage === "PICKED_UP" && (
            <span className="text-[15px]">
              {t.delivery.yourCourier}: {order.courier.name.split(" ")[0]}
              {order.courier.courier?.phone && <a href={`tel:${order.courier.courier.phone}`} className="link ms-2" dir="ltr">{order.courier.courier.phone}</a>}
            </span>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        {!placed ? <h1 className="font-display text-3xl font-semibold">{t.order.number} <span className="mono">{order.number}</span></h1> : <span />}
        <div className="flex gap-2">
          <Link href={`/order/${order.number}/invoice`} className="btn-ghost btn-sm"><LuPrinter className="h-4 w-4" /> {x.orderx.invoice}</Link>
          {isCustomer && settings.supportWhatsapp && (
            <a
              href={waLink(settings.supportWhatsapp, fmt(x.whatsapp.askTemplate, { number: order.number }))}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost btn-sm gap-1.5"
            >
              <LuMessageCircle className="h-4 w-4 text-ok" /> {x.whatsapp.contact}
            </a>
          )}
          {canCancel && <CancelOrderButton number={order.number} />}
        </div>
      </div>
      <OrderSummary
        order={order}
        t={t}
        locale={locale}
        itemExtra={(i) => {
          if (!isCustomer || !windowOpen || i.status === "CANCELLED") return null;
          const st = openReturn.get(i.id);
          if (st) return <p className="mt-2 text-sm text-copper-dark">{x.returns.statuses[st as keyof typeof x.returns.statuses]}</p>;
          const left = i.quantity - (i.returnedQty ?? 0);
          return left > 0 ? <ReturnRequestForm number={order.number} itemId={i.id} max={left} /> : null;
        }}
        asideExtra={
          order.status === "DELIVERED" ? (
            <p className="panel p-4 text-sm text-ink-soft">{windowOpen ? fmt(x.orderx.returnWindow, { days: settings.returnWindowDays }) : x.returns.expired}</p>
          ) : null
        }
      />
    </div>
  );
}
