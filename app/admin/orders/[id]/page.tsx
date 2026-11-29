import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import DeliveryPanel from "@/components/admin/DeliveryPanel";
import OrderStatusControl from "@/components/admin/OrderStatusControl";
import OrderSummary from "@/components/order/OrderSummary";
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
      items: { include: { product: { select: { slug: true } }, seller: { select: { storeName: true } } } },
      courier: { select: { name: true, courier: { select: { phone: true } } } },
    },
  });
  if (!order) notFound();
  const stores = Array.from(new Set(order.items.map((i) => i.seller?.storeName ?? "Netrixo")));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/orders" className="text-sm text-ink-mute hover:text-ink">{t.dashboard.orders}</Link>
          <h1 className="font-display text-2xl font-semibold">{t.dashboard.orderDetail}</h1>
        </div>
        {ordersPerm && <OrderStatusControl id={order.id} status={order.status} />}
      </div>
      <p className="text-sm text-ink-soft">{t.dashboard.sellers}: {stores.join(locale === "ar" ? "، " : ", ")}</p>
      {deliveryPerm && <DeliveryPanel order={order} t={t} locale={locale} />}
      <OrderSummary order={order} t={t} locale={locale} />
      <a href={`https://wa.me/2${order.phone}`} target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm">WhatsApp · {order.phone}</a>
    </div>
  );
}
