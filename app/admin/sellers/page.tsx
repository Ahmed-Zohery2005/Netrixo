import { requireTeam } from "@/lib/auth";
import Link from "next/link";
import { setCommission, setSellerStatus } from "@/app/actions/admin";
import ActionButton from "@/components/dashboard/ActionButton";
import { SellerStatusBadge } from "@/components/dashboard/ProductStatusBadge";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate } from "@/lib/money";
import { cn } from "@/lib/utils";

const STATUSES = ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"] as const;

export default async function AdminSellers({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireTeam("SELLERS");
  const sp = await searchParams;
  const { t, locale } = await getDictionary();
  const status = STATUSES.find((s) => s === sp.status);
  const sellers = await prisma.seller.findMany({
    where: status ? { status } : {},
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: { user: { select: { email: true, name: true } }, _count: { select: { products: true } } },
  });

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold mb-4">{t.dashboard.sellers}</h1>
      <div className="flex flex-wrap gap-2 mb-4">
        <Link href="/admin/sellers" className={cn("chip", !status ? "bg-ink text-white border-ink" : "border-line bg-white")}>{t.dashboard.filterAll}</Link>
        {STATUSES.map((s) => (
          <Link key={s} href={`/admin/sellers?status=${s}`} className={cn("chip", status === s ? "bg-ink text-white border-ink" : "border-line bg-white")}>
            {t.dashboard.sellerStatus[s]}
          </Link>
        ))}
      </div>
      {sellers.length === 0 ? (
        <p className="panel p-10 text-center text-ink-soft">{t.dashboard.noData}</p>
      ) : (
        <ul className="space-y-3">
          {sellers.map((s) => (
            <li key={s.id} className="panel p-4">
              <div className="flex flex-wrap items-start gap-3">
                <div className="flex-1 min-w-[220px]">
                  <div className="flex items-center gap-2">
                    <p className="font-display font-medium text-lg">{s.storeName}</p>
                    <SellerStatusBadge status={s.status} t={t} />
                  </div>
                  <p className="text-sm text-ink-mute">
                    {s.user.name} · <span dir="ltr">{s.user.email}</span> · <span dir="ltr">{s.phone}</span> · {s.city}
                  </p>
                  <p className="text-sm text-ink-mute">
                    {s.focus ? t.sell.focusOptions[s.focus as "HARDWARE" | "STUDY" | "STYLE"] : ""} · {t.dashboard.sellerSince} {formatDate(s.createdAt, locale)} · {t.dashboard.productsCount}: {s._count.products} · {t.dashboard.commission}: {s.commissionRate}%
                  </p>
                  {s.description && <p className="mt-2 text-[15px] text-ink-soft max-w-[80ch]">{s.description}</p>}
                  {s.rejectionReason && <p className="mt-1 text-sm text-sale">{s.rejectionReason}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {s.status === "APPROVED" && <Link href={`/store/${s.slug}`} className="btn-ghost btn-sm">{t.common.view}</Link>}
                  {(s.status === "PENDING" || s.status === "REJECTED") && (
                    <ActionButton action={setSellerStatus.bind(null, s.id, "APPROVED", undefined)} success={t.dashboard.approved} className="text-ok">{t.dashboard.approve}</ActionButton>
                  )}
                  {s.status === "PENDING" && (
                    <ActionButton action={async (reason) => { "use server"; return setSellerStatus(s.id, "REJECTED", reason); }} prompt={t.dashboard.rejectReason} success={t.dashboard.rejected} className="text-sale">{t.dashboard.reject}</ActionButton>
                  )}
                  {s.status === "APPROVED" && (
                    <ActionButton action={setSellerStatus.bind(null, s.id, "SUSPENDED", undefined)} confirm={t.dashboard.suspend + "?"} className="text-sale">{t.dashboard.suspend}</ActionButton>
                  )}
                  {s.status === "SUSPENDED" && (
                    <ActionButton action={setSellerStatus.bind(null, s.id, "APPROVED", undefined)} className="text-ok">{t.dashboard.reactivate}</ActionButton>
                  )}
                  <ActionButton action={setCommission.bind(null, s.id)} prompt={t.dashboard.commission}>{t.dashboard.commission}</ActionButton>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
