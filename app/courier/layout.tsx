import type { Metadata } from "next";
import { LuInbox, LuTruck } from "react-icons/lu";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { requireApprovedCourier } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";

export const metadata: Metadata = { robots: { index: false } };

export default async function CourierLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireApprovedCourier();
  const { t } = await getDictionary();
  const nav = [
    { href: "/courier", label: t.courier.available, icon: LuInbox, exact: true },
    { href: "/courier/deliveries", label: t.courier.mine, icon: LuTruck },
  ];
  return (
    <DashboardShell title={t.courier.dashboard} subtitle={user.name ?? ""} nav={nav} backLabel={t.dashboard.backToStore}>
      {children}
    </DashboardShell>
  );
}
