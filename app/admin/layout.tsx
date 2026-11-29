import type { Metadata } from "next";
import { LuBike, LuClipboardList, LuHistory, LuLayoutDashboard, LuPackage, LuRotateCcw, LuSettings, LuShieldCheck, LuStore, LuTags, LuTicket, LuUsers, LuWallet } from "react-icons/lu";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { requireTeam } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { can } from "@/lib/permissions";

export const metadata: Metadata = { robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireTeam();
  const { t } = await getDictionary();
  const [pendingOrders, pendingProducts, pendingSellers, pendingCouriers, awaitingOffers, openReturns, toVerify] = await Promise.all([
    can(user, "ORDERS") ? prisma.order.count({ where: { status: "PENDING" } }) : 0,
    can(user, "PRODUCTS") ? prisma.product.count({ where: { status: "PENDING" } }) : 0,
    can(user, "SELLERS") ? prisma.seller.count({ where: { status: "PENDING" } }) : 0,
    can(user, "DELIVERY") ? prisma.courier.count({ where: { status: "PENDING" } }) : 0,
    can(user, "DELIVERY") ? prisma.order.count({ where: { deliveryStage: "OPEN", offers: { some: { status: "PENDING" } } } }) : 0,
    can(user, "RETURNS") ? prisma.returnRequest.count({ where: { status: { in: ["REQUESTED", "RECEIVED"] } } }) : 0,
    can(user, "ORDERS") ? prisma.order.count({ where: { paymentStatus: "PENDING_REVIEW" } }) : 0,
  ]);
  const owner = user.role === "OWNER";
  const nav = [
    { href: "/admin", label: t.dashboard.overview, icon: LuLayoutDashboard, exact: true, show: true },
    { href: "/admin/orders", label: t.dashboard.orders, icon: LuClipboardList, badge: pendingOrders + awaitingOffers + toVerify, show: can(user, "ORDERS") || can(user, "DELIVERY") },
    { href: "/admin/products", label: t.dashboard.products, icon: LuPackage, badge: pendingProducts, show: can(user, "PRODUCTS") },
    { href: "/admin/categories", label: t.dashboard.categories, icon: LuTags, show: can(user, "PRODUCTS") },
    { href: "/admin/sellers", label: t.dashboard.sellers, icon: LuStore, badge: pendingSellers, show: can(user, "SELLERS") },
    { href: "/admin/couriers", label: t.dashboard.couriers, icon: LuBike, badge: pendingCouriers, show: can(user, "DELIVERY") },
    { href: "/admin/returns", label: t.x.nav.returns, icon: LuRotateCcw, badge: openReturns, show: can(user, "RETURNS") },
    { href: "/admin/coupons", label: t.x.nav.coupons, icon: LuTicket, show: can(user, "COUPONS") },
    { href: "/admin/finance", label: t.x.nav.finance, icon: LuWallet, show: can(user, "FINANCE") },
    { href: "/admin/users", label: t.dashboard.users, icon: LuUsers, show: can(user, "CUSTOMERS") },
    { href: "/admin/team", label: t.dashboard.team, icon: LuShieldCheck, show: owner },
    { href: "/admin/settings", label: t.x.nav.settings, icon: LuSettings, show: owner },
    { href: "/admin/audit", label: t.dashboard.audit, icon: LuHistory, show: owner },
  ].filter((n) => n.show);
  return (
    <DashboardShell
      title={t.nav.adminDashboard}
      subtitle={`${user.name} · ${t.dashboard.roles[user.role]}`}
      nav={nav}
      backLabel={t.dashboard.backToStore}
    >
      {children}
    </DashboardShell>
  );
}
