import type { Metadata } from "next";
import ComingSoon from "@/components/ComingSoon";
import { getSettings } from "@/lib/settings";
import Link from "next/link";
import { LuCircleAlert, LuCircleCheck, LuClock } from "react-icons/lu";
import CourierApplyForm from "@/components/courier/CourierApplyForm";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const [{ t }, st] = await Promise.all([getDictionary(), getSettings()]);
  if (!st.tradersEnabled) return { title: t.x.soon.title, robots: { index: false } };
  return { title: t.nav.deliverWithUs, description: t.courier.heroText, alternates: { canonical: "/deliver" } };
}

export default async function DeliverPage() {
  if (!(await getSettings()).tradersEnabled) return <ComingSoon />;
  const [{ t }, user] = await Promise.all([getDictionary(), getCurrentUser()]);
  const c = t.courier;
  const courier = user ? await prisma.courier.findUnique({ where: { userId: user.id } }) : null;
  const blockedRole = user && (user.role === "SELLER" || user.role === "STAFF" || user.role === "OWNER");

  return (
    <>
      <section className="container pt-6">
        <div className="rounded-[24px] bg-solder text-white p-6 sm:p-10 lg:p-14">
          <h1 className="font-display text-[34px] sm:text-5xl font-semibold leading-tight max-w-[18ch]">{c.heroTitle}</h1>
          <p className="mt-4 text-white/75 text-[17px] leading-8 max-w-[56ch]">{c.heroText}</p>
          <a href="#apply" className="btn-copper h-12 px-6 text-base mt-7">{c.apply}</a>
        </div>
      </section>
      <section className="container mt-12">
        <h2 className="section-title mb-6">{c.stepsTitle}</h2>
        <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {c.steps.map((s, i) => (
            <li key={s.title} className="panel p-5">
              <span className="inline-grid place-items-center h-9 w-9 rounded-full bg-solder text-copper-light font-display font-semibold">{i + 1}</span>
              <h3 className="mt-3 font-display font-medium text-lg">{s.title}</h3>
              <p className="mt-1 text-ink-soft text-[15px]">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
      <section id="apply" className="container mt-12 scroll-mt-40">
        <div className="max-w-2xl mx-auto panel p-6 sm:p-8">
          <h2 className="section-title">{c.formTitle}</h2>
          <div className="mt-6">
            {!user ? (
              <div>
                <p className="text-ink-soft">{c.loginFirst}</p>
                <div className="mt-4 flex gap-2">
                  <Link href="/login?callbackUrl=/deliver%23apply" className="btn-primary">{t.nav.login}</Link>
                  <Link href="/register?callbackUrl=/deliver%23apply" className="btn-ghost">{t.nav.register}</Link>
                </div>
              </div>
            ) : blockedRole && !courier ? (
              <p className="text-ink-soft">{c.notAvailable}</p>
            ) : courier?.status === "PENDING" ? (
              <div className="flex gap-3"><LuClock className="h-6 w-6 text-copper shrink-0" /><div><p className="font-display font-medium text-lg">{c.pendingTitle}</p><p className="text-ink-soft mt-1">{c.pendingText}</p></div></div>
            ) : courier?.status === "APPROVED" ? (
              <div className="flex gap-3"><LuCircleCheck className="h-6 w-6 text-ok shrink-0" /><div><p className="font-display font-medium text-lg">{c.approvedTitle}</p><Link href="/courier" className="btn-primary mt-3">{c.goDashboard}</Link></div></div>
            ) : courier?.status === "SUSPENDED" ? (
              <div className="flex gap-3"><LuCircleAlert className="h-6 w-6 text-sale shrink-0" /><div><p className="font-display font-medium text-lg">{c.suspendedTitle}</p><p className="text-ink-soft mt-1">{c.suspendedText}</p></div></div>
            ) : (
              <>
                {courier?.status === "REJECTED" && (
                  <div className="mb-5 rounded-[12px] bg-sale/5 border border-sale/20 p-4">
                    <p className="font-medium text-sale">{c.rejectedTitle}</p>
                    <p className="text-sm text-ink-soft mt-1">{fmt(c.rejectedText, { reason: courier.rejectionReason || "—" })}</p>
                  </div>
                )}
                <CourierApplyForm
                  defaults={courier ? { phone: courier.phone, vehicle: courier.vehicle, city: courier.city, governorates: (courier.governorates as string[]) ?? [] } : {}}
                />
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
