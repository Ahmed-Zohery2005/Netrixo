import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Logo from "@/components/Logo";
import PrintButton from "@/components/order/PrintButton";
import { getCurrentUser, getFreshUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { governorateLabel } from "@/lib/governorates";
import { guestOrderNumber } from "@/lib/order-access";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate, formatPrice } from "@/lib/money";
import { can } from "@/lib/permissions";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { robots: { index: false } };

export default async function InvoicePage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const [{ t, locale }, user, guest, settings] = await Promise.all([getDictionary(), getCurrentUser(), guestOrderNumber(), getSettings()]);
  const order = await prisma.order.findUnique({ where: { number }, include: { items: { orderBy: { id: "asc" } } } });
  if (!order) notFound();
  const isCustomer = (user && order.userId === user.id) || guest === order.number;
  const staff = user && (user.role === "OWNER" || user.role === "STAFF") ? await getFreshUser() : null;
  const isTeam = !!staff && staff.totpEnabled && can(staff, "ORDERS");
  if (!isCustomer && !isTeam) notFound();
  const inv = t.x.invoice;
  const sep = locale === "ar" ? "، " : ", ";
  const items = order.items.filter((i) => i.status !== "CANCELLED");
  return (
    <div className="container max-w-3xl py-8">
      <div className="no-print mb-4 flex justify-end"><PrintButton label={t.x.orderx.print} /></div>
      <article className="bg-white border border-line rounded-[16px] p-8 print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-6 pb-6 border-b border-line">
          <div>
            <Logo />
            <p className="mt-3 text-sm text-ink-soft leading-6">
              {/* No address on the invoice: the owner does not publish one. Contact lines only when configured. */}
              {settings.supportPhone && <span dir="ltr">{settings.supportPhone}</span>}
              {settings.supportPhone && settings.supportEmail && " — "}
              {settings.supportEmail && <span dir="ltr">{settings.supportEmail}</span>}
            </p>
          </div>
          <div className="text-end">
            <h1 className="font-display text-2xl font-semibold">{inv.title}</h1>
            <p className="mono mt-1" dir="ltr">{order.number}</p>
            <p className="text-sm text-ink-soft mt-1">{inv.date}: {formatDate(order.createdAt, locale)}</p>
          </div>
        </header>
        <section className="py-6 border-b border-line text-[15px]">
          <p className="text-sm text-ink-mute">{inv.billTo}</p>
          <p className="font-medium mt-1">{order.fullName}</p>
          <p className="text-ink-soft">{order.address}{sep}{order.city}{sep}{governorateLabel(order.governorate, t.governorates)}</p>
          <p className="text-ink-soft" dir="ltr">{order.phone}</p>
        </section>
        <table className="w-full text-[15px] mt-4">
          <thead>
            <tr className="text-ink-mute text-sm border-b border-line">
              <th className="text-start font-normal py-2">{inv.item}</th>
              <th className="font-normal py-2 w-16">{inv.qty}</th>
              <th className="text-end font-normal py-2 w-28">{inv.unit}</th>
              <th className="text-end font-normal py-2 w-28">{inv.total}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id} className="border-b border-line">
                <td className="py-2.5">{i.title}{i.condition === "USED" && <span className="text-ink-mute"> ({t.x.condition.usedBadge})</span>}</td>
                <td className="py-2.5 text-center">{i.quantity}</td>
                <td className="py-2.5 text-end">{formatPrice(i.price, locale)}</td>
                <td className="py-2.5 text-end">{formatPrice(i.price * i.quantity, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="mt-4 ms-auto max-w-xs space-y-1.5 text-[15px]">
          <div className="flex justify-between"><dt className="text-ink-soft">{t.cart.subtotal}</dt><dd>{formatPrice(order.subtotal, locale)}</dd></div>
          {order.discount > 0 && <div className="flex justify-between"><dt className="text-ink-soft">{t.x.orderx.discount}</dt><dd>−{formatPrice(order.discount, locale)}</dd></div>}
          <div className="flex justify-between"><dt className="text-ink-soft">{t.cart.shipping}</dt><dd>{order.shipping === 0 ? t.cart.free : formatPrice(order.shipping, locale)}</dd></div>
          <div className="flex justify-between text-lg font-semibold pt-2 border-t border-line"><dt>{t.cart.total}</dt><dd>{formatPrice(order.total, locale)}</dd></div>
          {order.refunded > 0 && <div className="flex justify-between text-sm"><dt className="text-ink-soft">{t.x.orderx.refunded}</dt><dd>{formatPrice(order.refunded, locale)}</dd></div>}
        </dl>
        <p className="mt-6 text-sm text-ink-soft">{inv.paymentMethod}: {t.order.payments[order.paymentMethod]} ({t.x.payment.statuses[order.paymentStatus]})</p>
        <p className="mt-8 text-center text-sm text-ink-mute">{inv.thanks}</p>
      </article>
    </div>
  );
}
