import type { Metadata } from "next";
import Link from "next/link";
import { LuBell } from "react-icons/lu";
import { markNotificationsRead } from "@/app/actions/account";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate } from "@/lib/money";
import { renderNotification } from "@/lib/notify";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.nav.notifications, robots: { index: false } };
}

export default async function NotificationsPage() {
  const user = await requireUser("/notifications");
  const { t, locale } = await getDictionary();
  const list = await prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
  const unread = list.some((n) => !n.isRead);

  return (
    <div className="container pt-8 max-w-3xl">
      <div className="flex items-center justify-between mb-6 gap-4">
        <h1 className="font-display text-3xl font-semibold">{t.nav.notifications}</h1>
        {unread && (
          <form action={markNotificationsRead}>
            <button className="btn-ghost btn-sm">{t.account.markAllRead}</button>
          </form>
        )}
      </div>
      {list.length === 0 ? (
        <div className="panel p-10 text-center text-ink-soft">
          <LuBell className="h-8 w-8 mx-auto mb-3 text-ink-mute" />
          {t.account.notificationsEmpty}
        </div>
      ) : (
        <ul className="panel divide-y divide-line">
          {list.map((n) => {
            const r = renderNotification(n, t);
            const body = (
              <div className={cn("p-4 flex gap-3", !n.isRead && "bg-brand-tint/50")}>
                <span className={cn("mt-2 h-2 w-2 rounded-full shrink-0", n.isRead ? "bg-transparent" : "bg-brand")} />
                <div className="flex-1">
                  <p className="font-medium">{r.title}</p>
                  {r.body && <p className="text-ink-soft text-[15px] mt-0.5">{r.body}</p>}
                  <p className="text-xs text-ink-mute mt-1">{formatDate(n.createdAt, locale, true)}</p>
                </div>
              </div>
            );
            return <li key={n.id}>{n.link ? <Link href={n.link} className="block hover:bg-paper">{body}</Link> : body}</li>;
          })}
        </ul>
      )}
    </div>
  );
}
