import type { Metadata } from "next";
import { LuTriangleAlert } from "react-icons/lu";
import SecurityPanel from "@/components/security/SecurityPanel";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate } from "@/lib/money";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.security.title, robots: { index: false } };
}

export default async function SecurityPage({ searchParams }: { searchParams: Promise<{ required?: string }> }) {
  const session = await requireUser("/account/security");
  const { required } = await searchParams;
  const { t, locale } = await getDictionary();
  const [user, activity] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.id }, select: { totpEnabled: true, role: true, lastLoginAt: true, lastLoginIp: true } }),
    prisma.auditLog.findMany({ where: { actorId: session.id }, orderBy: { createdAt: "desc" }, take: 15 }),
  ]);
  if (!user) return null;

  return (
    <div className="container pt-8 max-w-3xl">
      <h1 className="font-display text-3xl font-semibold mb-6">{t.security.title}</h1>
      {required && !user.totpEnabled && (
        <p className="panel p-4 mb-5 flex gap-3 items-start bg-copper-tint border-copper/30">
          <LuTriangleAlert className="h-5 w-5 text-copper shrink-0 mt-0.5" /> {t.security.required}
        </p>
      )}
      <SecurityPanel enabled={user.totpEnabled} isOwner={user.role === "OWNER"} />
      <section className="panel mt-5">
        <h2 className="font-display text-lg font-medium p-5 pb-3">{t.security.recent}</h2>
        {activity.length === 0 ? (
          <p className="px-5 pb-5 text-ink-soft">{t.security.noActivity}</p>
        ) : (
          <ul className="divide-y divide-line">
            {activity.map((a) => (
              <li key={a.id} className="px-5 py-3 flex flex-wrap gap-x-4 text-sm">
                <span className="font-mono" dir="ltr">{a.action}</span>
                <span className="text-ink-mute" dir="ltr">{a.ip ?? ""}</span>
                <span className="ms-auto text-ink-mute">{formatDate(a.createdAt, locale, true)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
