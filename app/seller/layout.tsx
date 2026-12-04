import type { Metadata } from "next";
import ComingSoon from "@/components/ComingSoon";
import { getSettings } from "@/lib/settings";
import { LuClipboardList, LuLayoutDashboard, LuPackage, LuPlus, LuSettings, LuWallet } from "react-icons/lu";
import { prisma } from "@/lib/db";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { requireApprovedSeller } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";

export const metadata: Metadata = { robots: { index: false } };

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  if (!(await getSettings()).tradersEnabled) return <ComingSoon />;
  const { seller } = await requireApprovedSeller();
  const { t } = await getDictionary();
  const toPrepare = await prisma.orderItem.count({ where: { sellerId: seller.id, status: { in: ["PENDING", "PREPARING"] }, order: { status: { in: ["PENDING", "CONFIRMED"] } } } });
  const nav = [
    { href: "/seller", label: t.dashboard.overview, icon: LuLayoutDashboard, exact: true },
    { href: "/seller/products", label: t.dashboard.products, icon: LuPackage, exact: true },
    { href: "/seller/products/new", label: t.dashboard.addProduct, icon: LuPlus },
    { href: "/seller/orders", label: t.dashboard.orders, icon: LuClipboardList, badge: toPrepare },
    { href: "/seller/earnings", label: t.x.nav.earnings, icon: LuWallet },
    { href: "/seller/settings", label: t.dashboard.settings, icon: LuSettings },
  ];
  return (
    <DashboardShell title={t.nav.sellerDashboard} subtitle={seller.storeName} nav={nav} backLabel={t.dashboard.backToStore}>
      {children}
    </DashboardShell>
  );
}
