import type { Metadata } from "next";
import ComingSoon from "@/components/ComingSoon";
import { getSettings } from "@/lib/settings";
import { LuInbox, LuTruck, LuWallet } from "react-icons/lu";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { requireApprovedCourier } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";

export const metadata: Metadata = { robots: { index: false } };

export default async function CourierLayout({ children }: { children: React.ReactNode }) {
  const { user, courier } = await requireApprovedCourier();
  // The store's own (in-house) couriers and the team keep their dashboard when the outside programme is closed.
  if (!(await getSettings()).tradersEnabled && !courier.inHouse && user.role === "COURIER") return <ComingSoon />;
  const { t } = await getDictionary();
  const nav = [
    { href: "/courier", label: t.courier.available, icon: LuInbox, exact: true },
    { href: "/courier/deliveries", label: t.courier.mine, icon: LuTruck },
    { href: "/courier/earnings", label: t.x.nav.earnings, icon: LuWallet },
  ];
  return (
    <DashboardShell title={t.courier.dashboard} subtitle={user.name ?? ""} nav={nav} backLabel={t.dashboard.backToStore}>
      {children}
    </DashboardShell>
  );
}
