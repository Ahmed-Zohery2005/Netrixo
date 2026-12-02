import { setUserBlocked } from "@/app/actions/admin";
import ActionButton from "@/components/dashboard/ActionButton";
import Pagination from "@/components/Pagination";
import { requireTeam } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate } from "@/lib/money";

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireTeam("CUSTOMERS");
  const sp = await searchParams;
  const { t, locale } = await getDictionary();
  const q = (sp.q ?? "").trim();
  const page = Math.max(1, Number(sp.page) || 1);
  const where = q ? { OR: [{ email: { contains: q, mode: "insensitive" as const } }, { name: { contains: q, mode: "insensitive" as const } }, { phone: { contains: q, mode: "insensitive" as const } }] } : {};
  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 40,
      skip: (page - 1) * 40,
      select: { id: true, name: true, email: true, role: true, createdAt: true, lockedUntil: true, _count: { select: { orders: true } } },
    }),
  ]);
  const far = new Date("2900-01-01");
  return (
    <div>
      <div className="flex items-center justify-between gap-4 mb-4">
        <h1 className="font-display text-2xl font-semibold">{t.dashboard.users}</h1>
        <form action="/admin/users"><input name="q" type="search" aria-label={t.common.search} defaultValue={q} placeholder={t.common.search} className="field h-9 text-sm w-56" /></form>
      </div>
      <div className="panel overflow-x-auto">
        <table className="w-full text-[15px]">
          <thead className="text-sm text-ink-mute">
            <tr className="border-b border-line">
              <th className="p-3 text-start font-medium">{t.auth.name}</th>
              <th className="p-3 text-start font-medium">{t.auth.email}</th>
              <th className="p-3 text-start font-medium">{t.dashboard.ordersCount}</th>
              <th className="p-3 text-start font-medium">{t.common.date}</th>
              <th className="p-3 text-start font-medium">{t.common.status}</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users.map((u) => {
              const blocked = !!u.lockedUntil && u.lockedUntil > far;
              const team = u.role === "OWNER" || u.role === "STAFF";
              return (
                <tr key={u.id}>
                  <td className="p-3">{u.name}</td>
                  <td className="p-3 text-sm" dir="ltr">{u.email}</td>
                  <td className="p-3">{u._count.orders}</td>
                  <td className="p-3 text-sm">{formatDate(u.createdAt, locale)}</td>
                  <td className="p-3 text-sm">
                    {t.dashboard.roles[u.role]}
                    {blocked && <span className="badge bg-sale/10 text-sale ms-2">{t.dashboard.blocked}</span>}
                  </td>
                  <td className="p-3 text-end">
                    {!team && (
                      <ActionButton
                        action={setUserBlocked.bind(null, u.id, !blocked)}
                        confirm={blocked ? undefined : t.dashboard.confirmDelete}
                        className={blocked ? "" : "text-sale"}
                      >
                        {blocked ? t.dashboard.unblock : t.dashboard.block}
                      </ActionButton>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / 40))} hrefFor={(p) => `/admin/users?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`} t={t} />
    </div>
  );
}
