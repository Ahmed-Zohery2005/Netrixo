import { redirect } from "next/navigation";
import Pagination from "@/components/Pagination";
import { requireTeam } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate } from "@/lib/money";

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ page?: string; q?: string }> }) {
  const me = await requireTeam();
  if (me.role !== "OWNER") redirect("/admin");
  const sp = await searchParams;
  const { t, locale } = await getDictionary();
  const page = Math.max(1, Number(sp.page) || 1);
  const q = (sp.q ?? "").trim();
  const where = q ? { OR: [{ action: { contains: q, mode: "insensitive" as const } }, { ip: { contains: q, mode: "insensitive" as const } }, { actor: { email: { contains: q, mode: "insensitive" as const } } }] } : {};
  const [total, logs] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, take: 50, skip: (page - 1) * 50, include: { actor: { select: { name: true, email: true } } } }),
  ]);
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <h1 className="font-display text-2xl font-semibold">{t.team.auditTitle}</h1>
          <p className="text-ink-soft text-sm mt-1">{t.team.auditText}</p>
        </div>
        <form action="/admin/audit"><input name="q" type="search" aria-label={t.common.search} defaultValue={q} placeholder={t.common.search} className="field h-9 text-sm w-56" /></form>
      </div>
      <div className="panel overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-ink-mute">
            <tr className="border-b border-line">
              <th className="p-3 text-start font-medium">{t.common.date}</th>
              <th className="p-3 text-start font-medium">{t.team.actor}</th>
              <th className="p-3 text-start font-medium">{t.team.action}</th>
              <th className="p-3 text-start font-medium">{t.team.target}</th>
              <th className="p-3 text-start font-medium">{t.team.ip}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {logs.map((l) => (
              <tr key={l.id} className={l.action.startsWith("auth.failed") || l.action === "auth.locked" ? "bg-sale/5" : ""}>
                <td className="p-3 whitespace-nowrap">{formatDate(l.createdAt, locale, true)}</td>
                <td className="p-3">{l.actor ? <>{l.actor.name} <span className="text-ink-mute" dir="ltr">({l.actor.email})</span></> : t.team.system}</td>
                <td className="p-3 font-mono" dir="ltr">{l.action}</td>
                <td className="p-3 text-ink-mute max-w-[280px] truncate" dir="ltr" title={l.meta ? JSON.stringify(l.meta) : ""}>
                  {l.meta && typeof l.meta === "object" && "number" in (l.meta as object) ? String((l.meta as Record<string, unknown>).number) : l.target ?? ""}
                </td>
                <td className="p-3 font-mono" dir="ltr">{l.ip ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {logs.length === 0 && <p className="p-8 text-center text-ink-soft">{t.dashboard.noData}</p>}
      </div>
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / 50))} hrefFor={(p) => `/admin/audit?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`} t={t} />
    </div>
  );
}
