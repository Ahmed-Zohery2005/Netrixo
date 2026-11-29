import type { Metadata } from "next";
import Link from "next/link";
import ProfileForms from "@/components/account/ProfileForms";
import StatusBadge from "@/components/order/StatusBadge";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate, formatPrice } from "@/lib/money";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.account.title, robots: { index: false } };
}

export default async function AccountPage() {
  const user = await requireUser("/account");
  const { t, locale } = await getDictionary();
  const [profile, orders] = await Promise.all([
    prisma.user.findUnique({ where: { id: user.id }, select: { name: true, email: true, phone: true } }),
    prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { items: { select: { image: true }, take: 4 }, _count: { select: { items: true } } },
    }),
  ]);

  return (
    <div className="container pt-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="font-display text-3xl font-semibold">{t.account.title}</h1>
        <div className="flex gap-2">
          <Link href="/account/addresses" className="btn-ghost btn-sm">{t.x.nav.addresses}</Link>
          <Link href="/account/security" className="btn-ghost btn-sm">{t.nav.security}</Link>
        </div>
      </div>
      <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
        <section>
          <h2 className="font-display text-xl font-medium mb-3">{t.account.orders}</h2>
          {orders.length === 0 ? (
            <div className="panel p-8 text-center">
              <p className="text-ink-soft">{t.account.noOrders}</p>
              <Link href="/shop" className="btn-primary mt-4">{t.cart.continue}</Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {orders.map((o) => (
                <li key={o.id}>
                  <Link href={`/order/${o.number}`} className="panel p-4 flex flex-wrap items-center gap-4 hover:border-ink/25">
                    <div className="flex -space-x-3 rtl:space-x-reverse">
                      {o.items.map((i, idx) => (
                        <img key={idx} src={i.image} alt="" className="h-12 w-12 rounded-lg border-2 border-white object-cover" />
                      ))}
                    </div>
                    <div className="flex-1 min-w-[140px]">
                      <p className="font-medium" dir="ltr">{o.number}</p>
                      <p className="text-sm text-ink-mute">{formatDate(o.createdAt, locale)}</p>
                    </div>
                    <StatusBadge status={o.status} t={t} />
                    <p className="font-display font-semibold">{formatPrice(o.total, locale)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <ProfileForms name={profile?.name ?? ""} email={profile?.email ?? ""} phone={profile?.phone ?? ""} />
      </div>
    </div>
  );
}
