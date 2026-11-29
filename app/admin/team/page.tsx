import { redirect } from "next/navigation";
import { removeTeamMember, resetTeamTwoFactor } from "@/app/actions/team";
import { AddTeamMemberForm, EditPermissionsForm } from "@/components/admin/TeamForms";
import ActionButton from "@/components/dashboard/ActionButton";
import { requireTeam } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate } from "@/lib/money";

export default async function TeamPage() {
  const me = await requireTeam();
  if (me.role !== "OWNER") redirect("/admin");
  const { t, locale } = await getDictionary();
  const team = await prisma.user.findMany({
    where: { role: { in: ["OWNER", "STAFF"] } },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    select: { id: true, name: true, email: true, role: true, permissions: true, totpEnabled: true, lastLoginAt: true, lastLoginIp: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">{t.team.title}</h1>
        <p className="text-ink-soft mt-1 max-w-[70ch]">{t.team.text}</p>
      </div>
      <section className="panel p-5">
        <h2 className="font-display font-medium text-lg mb-4">{t.team.add}</h2>
        <AddTeamMemberForm />
      </section>
      <ul className="space-y-3">
        {team.map((u) => (
          <li key={u.id} className="panel p-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-display font-medium text-lg">{u.name}</p>
              <span className="badge bg-paper border border-line">{u.role === "OWNER" ? t.team.owner : t.dashboard.roles.STAFF}</span>
              <span className={`badge ${u.totpEnabled ? "bg-[#E4F5EC] text-ok" : "bg-copper-tint text-[#8a560f]"}`}>
                {u.totpEnabled ? t.team.twoFactorOn : t.team.twoFactorOff}
              </span>
            </div>
            <p className="text-sm text-ink-mute mt-1">
              <span dir="ltr">{u.email}</span> · {t.team.lastLogin}: {u.lastLoginAt ? `${formatDate(u.lastLoginAt, locale, true)} (${u.lastLoginIp ?? "?"})` : t.team.never}
            </p>
            {u.role === "STAFF" && (
              <div className="mt-3 space-y-3">
                <EditPermissionsForm id={u.id} selected={Array.isArray(u.permissions) ? (u.permissions as string[]) : []} />
                <div className="flex flex-wrap gap-2">
                  {u.totpEnabled && (
                    <ActionButton action={resetTeamTwoFactor.bind(null, u.id)} confirm={t.team.confirmReset2fa}>{t.team.reset2fa}</ActionButton>
                  )}
                  <ActionButton action={removeTeamMember.bind(null, u.id)} confirm={t.team.confirmRemove} success={t.team.removed} className="text-sale">{t.team.remove}</ActionButton>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
