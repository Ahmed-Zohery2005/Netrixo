import Link from "next/link";
import ItemFulfilControls from "@/components/dashboard/ItemFulfilControls";
import StatusBadge from "@/components/order/StatusBadge";
import { requireApprovedSeller } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { governorateLabel } from "@/lib/governorates";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate, formatPrice } from "@/lib/money";
import { lineSplit, readiness } from "@/lib/order-logic";
import { cn } from "@/lib/utils";

const TONE: Record<string, string> = {
  PENDING: "bg-line/60 text-ink-soft",
  PREPARING: "bg-copper-tint text-copper-dark",
  READY: "bg-brand-tint text-brand",
  CANCELLED: "bg-sale/10 text-sale",
};

export default async function SellerOrders({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { seller } = await requireApprovedSeller();
  const { t, locale } = await getDictionary();
  const x = t.x;
  const sp = await searchParams;
  const todo = sp.view !== "all";
  const orders = await prisma.order.findMany({
    where: {
      items: { some: { sellerId: seller.id, ...(todo ? { status: { in: ["PENDING", "PREPARING"] } } : {}) } },
      ...(todo ? { status: { in: ["PENDING", "CONFIRMED"] } } : {}),
    },
    orderBy: { createdAt: todo ? "asc" : "desc" },
    take: 100,
    include: { items: true, courier: { select: { name: true, courier: { select: { phone: true } } } } },
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h1 className="font-display text-2xl font-semibold">{t.dashboard.orders}</h1>
        <div className="flex gap-1 rounded-[10px] bg-paper p-1 text-sm">
          <Link href="/seller/orders" className={cn("px-3 py-1.5 rounded-md", todo && "bg-white shadow-sm font-medium")}>{x.seller2.toPrepare}</Link>
          <Link href="/seller/orders?view=all" className={cn("px-3 py-1.5 rounded-md", !todo && "bg-white shadow-sm font-medium")}>{x.home.all}</Link>
        </div>
      </div>
      {!seller.pickupAddress && (
        <p className="panel p-4 mb-4 border-copper/40 bg-copper-tint/60 text-[15px]">
          {x.seller2.pickupAddress} — <Link href="/seller/settings" className="link">{t.dashboard.settings}</Link>
        </p>
      )}
      {orders.length === 0 ? (
        <p className="panel p-10 text-center text-ink-soft">{t.dashboard.noData}</p>
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => {
            const mine = o.items.filter((i) => i.sellerId === seller.id);
            const net = mine.reduce((s, i) => s + lineSplit(i).net, 0);
            const r = readiness(o.items);
            return (
              <li key={o.id} className="panel">
                <div className="flex flex-wrap items-center gap-3 p-4 border-b border-line">
                  <p className="font-medium mono" dir="ltr">{o.number}</p>
                  <p className="text-sm text-ink-mute">{formatDate(o.createdAt, locale, true)}</p>
                  {(o.status === "PENDING" || o.status === "CONFIRMED") && (
                    <span className={cn("badge", r.allReady ? "bg-ok/10 text-ok" : "bg-line/60 text-ink-soft")}>
                      {r.allReady ? x.orderx.allReady : fmt(x.fulfil.waiting, { count: r.waiting })}
                    </span>
                  )}
                  <StatusBadge status={o.status} t={t} className="ms-auto" />
                </div>
                <div className="grid md:grid-cols-[1fr_260px]">
                  <div className="p-4">
                    <p className="text-sm text-ink-mute mb-2">{x.fulfil.yours}</p>
                    <ul className="space-y-3">
                      {mine.map((i) => (
                        <li key={i.id} className="flex gap-3">
                          <img src={i.image} alt="" className="h-12 w-12 rounded-lg object-cover border border-line" />
                          <div className="flex-1 min-w-0">
                            <p className="text-[15px] leading-snug">{i.title}{i.condition === "USED" && <span className="ms-1.5 badge text-[11px] px-1.5 py-0 bg-ink text-white align-middle">{x.condition.usedBadge}</span>}</p>
                            <p className="text-sm text-ink-mute">{i.quantity} × {formatPrice(i.price, locale)}</p>
                            <span className={cn("badge text-[12px] mt-1", TONE[i.status])}>{x.orderx.itemStatuses[i.status]}</span>
                            {i.cancelReason && <p className="text-xs text-sale mt-1">{i.cancelReason}</p>}
                            <ItemFulfilControls id={i.id} status={i.status} orderStatus={o.status} t={t} />
                          </div>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 font-display font-medium">{x.finance.earned}: {formatPrice(net, locale)}</p>
                  </div>
                  <div className="p-4 md:border-s border-t md:border-t-0 border-line text-sm text-ink-soft space-y-1">
                    <p className="text-ink-mute">{x.fulfil.customerArea}</p>
                    <p className="font-medium text-ink">{o.fullName.split(" ")[0]}</p>
                    <p>{o.city}{locale === "ar" ? "، " : ", "}{governorateLabel(o.governorate, t.governorates)}</p>
                    <p className="text-ink-mute">{t.order.payments[o.paymentMethod]}</p>
                    {o.courier && (
                      <p className="pt-2">
                        {t.delivery.yourCourier}: <span className="text-ink">{o.courier.name}</span>{" "}
                        {o.courier.courier?.phone && <a href={`tel:${o.courier.courier.phone}`} className="link" dir="ltr">{o.courier.courier.phone}</a>}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
