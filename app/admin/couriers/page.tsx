import Link from "next/link";
import { setCourierStatus, toggleInHouse } from "@/app/actions/delivery";
import ActionButton from "@/components/dashboard/ActionButton";
import { SellerStatusBadge } from "@/components/dashboard/ProductStatusBadge";
import { requireTeam } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { governorateLabel } from "@/lib/governorates";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate, formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

const STATUSES = ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"] as const;

export default async function AdminCouriers({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireTeam("DELIVERY");
  const sp = await searchParams;
  const { t, locale } = await getDictionary();
  const status = STATUSES.find((s) => s === sp.status);
  const couriers = await prisma.courier.findMany({
    where: status ? { status } : {},
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: { user: { select: { id: true, name: true, email: true } } },
  });
  const stats = await prisma.order.groupBy({
    by: ["courierId"],
    where: { courierId: { in: couriers.map((c) => c.userId) }, deliveryStage: "DELIVERED" },
    _count: true,
    _sum: { courierFee: true },
  });
  const statOf = new Map(stats.map((s) => [s.courierId, s]));

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold mb-4">{t.delivery.couriersTitle}</h1>
      <div className="flex flex-wrap gap-2 mb-4">
        <Link href="/admin/couriers" className={cn("chip", !status ? "bg-ink text-white border-ink" : "border-line bg-white")}>{t.dashboard.filterAll}</Link>
        {STATUSES.map((s) => (
          <Link key={s} href={`/admin/couriers?status=${s}`} className={cn("chip", status === s ? "bg-ink text-white border-ink" : "border-line bg-white")}>
            {t.dashboard.sellerStatus[s]}
          </Link>
        ))}
      </div>
      {couriers.length === 0 ? (
        <p className="panel p-10 text-center text-ink-soft">{t.dashboard.noData}</p>
      ) : (
        <ul className="space-y-3">
          {couriers.map((c) => {
            const st = statOf.get(c.userId);
            const areas = (Array.isArray(c.governorates) ? (c.governorates as string[]) : []).map((g) => governorateLabel(g, t.governorates));
            return (
              <li key={c.id} className="panel p-4 flex flex-wrap gap-3 items-start">
                <div className="flex-1 min-w-[240px]">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-display font-medium text-lg">{c.user.name}</p>
                    <SellerStatusBadge status={c.status} t={t} />
                    {c.inHouse && <span className="badge bg-copper-tint text-[#8a560f]">{t.delivery.inHouse}</span>}
                  </div>
                  <p className="text-sm text-ink-mute">
                    <span dir="ltr">{c.user.email}</span> · <a href={`tel:${c.phone}`} className="link" dir="ltr">{c.phone}</a> · {t.courier.vehicles[c.vehicle as keyof typeof t.courier.vehicles] ?? c.vehicle} · {c.city}
                  </p>
                  <p className="text-sm text-ink-soft mt-1">{t.delivery.areas}: {areas.join(locale === "ar" ? "، " : ", ")}</p>
                  <p className="text-sm text-ink-mute mt-1">
                    {t.dashboard.sellerSince} {formatDate(c.createdAt, locale)} · {t.courier.delivered}: {st?._count ?? 0} · {t.courier.earnings}: {formatPrice(st?._sum.courierFee ?? 0, locale)}
                  </p>
                  {c.rejectionReason && <p className="text-sm text-sale mt-1">{c.rejectionReason}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {(c.status === "PENDING" || c.status === "REJECTED" || c.status === "SUSPENDED") && (
                    <ActionButton action={setCourierStatus.bind(null, c.id, "APPROVED", undefined)} success={t.dashboard.approved} className="text-ok">
                      {c.status === "SUSPENDED" ? t.dashboard.reactivate : t.dashboard.approve}
                    </ActionButton>
                  )}
                  {c.status === "PENDING" && (
                    <ActionButton action={async (reason) => { "use server"; return setCourierStatus(c.id, "REJECTED", reason); }} prompt={t.dashboard.rejectReason} className="text-sale">{t.dashboard.reject}</ActionButton>
                  )}
                  {c.status === "APPROVED" && (
                    <>
                      <ActionButton action={toggleInHouse.bind(null, c.id)}>{c.inHouse ? t.delivery.removeInHouse : t.delivery.makeInHouse}</ActionButton>
                      <ActionButton action={setCourierStatus.bind(null, c.id, "SUSPENDED", undefined)} confirm={t.dashboard.suspend + "?"} className="text-sale">{t.dashboard.suspend}</ActionButton>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
