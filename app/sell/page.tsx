import type { Metadata } from "next";
import ComingSoon from "@/components/ComingSoon";
import { getSettings } from "@/lib/settings";
import Link from "next/link";
import { LuCircleAlert, LuCircleCheck, LuClock } from "react-icons/lu";
import ApplyForm from "@/components/seller/ApplyForm";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const [{ t }, st] = await Promise.all([getDictionary(), getSettings()]);
  if (!st.tradersEnabled) return { title: t.x.soon.title, robots: { index: false } };
  return { title: t.nav.sellOnNetrixo, description: t.sell.heroText, alternates: { canonical: "/sell" } };
}

export default async function SellPage() {
  if (!(await getSettings()).tradersEnabled) return <ComingSoon />;
  const [{ t }, user] = await Promise.all([getDictionary(), getCurrentUser()]);
  const seller = user ? await prisma.seller.findUnique({ where: { userId: user.id } }) : null;

  return (
    <>
      <section className="container pt-6">
        <div className="rounded-[24px] bg-ink text-white p-6 sm:p-10 lg:p-14 grid lg:grid-cols-[1.2fr_1fr] gap-10 items-center">
          <div>
            <h1 className="font-display text-[34px] sm:text-5xl font-semibold leading-tight">{t.sell.heroTitle}</h1>
            <p className="mt-4 text-white/75 text-[17px] leading-8 max-w-[54ch]">{t.sell.heroText}</p>
            <a href="#apply" className="btn-copper h-12 px-6 text-base mt-7">{t.sell.apply}</a>
          </div>
          <ul className="grid gap-3">
            {t.sell.why.map((w) => (
              <li key={w} className="flex gap-3 items-start rounded-[14px] bg-white/[0.06] border border-white/10 p-4">
                <LuCircleCheck className="h-5 w-5 text-copper-light shrink-0 mt-0.5" />
                <span className="text-white/90">{w}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container mt-14">
        <h2 className="section-title mb-6">{t.sell.stepsTitle}</h2>
        <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {t.sell.steps.map((s, i) => (
            <li key={s.title} className="panel p-5">
              <span className="inline-grid place-items-center h-9 w-9 rounded-full bg-solder text-copper-light font-display font-semibold">{i + 1}</span>
              <h3 className="mt-3 font-display font-medium text-lg">{s.title}</h3>
              <p className="mt-1 text-ink-soft text-[15px]">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="apply" className="container mt-14 scroll-mt-40">
        <div className="max-w-2xl mx-auto panel p-6 sm:p-8">
          <h2 className="section-title">{t.sell.formTitle}</h2>
          <div className="mt-6">
            {!user ? (
              <div>
                <p className="text-ink-soft">{t.sell.loginFirst}</p>
                <div className="mt-4 flex gap-2">
                  <Link href="/login?callbackUrl=/sell%23apply" className="btn-primary">{t.nav.login}</Link>
                  <Link href="/register?callbackUrl=/sell%23apply" className="btn-ghost">{t.nav.register}</Link>
                </div>
              </div>
            ) : seller?.status === "PENDING" ? (
              <div className="flex gap-3">
                <LuClock className="h-6 w-6 text-copper shrink-0" />
                <div>
                  <p className="font-display font-medium text-lg">{t.sell.pendingTitle}</p>
                  <p className="text-ink-soft mt-1">{t.sell.pendingText}</p>
                </div>
              </div>
            ) : seller?.status === "APPROVED" ? (
              <div className="flex gap-3">
                <LuCircleCheck className="h-6 w-6 text-ok shrink-0" />
                <div>
                  <p className="font-display font-medium text-lg">{t.sell.approvedTitle}</p>
                  <Link href="/seller" className="btn-primary mt-3">{t.sell.goDashboard}</Link>
                </div>
              </div>
            ) : seller?.status === "SUSPENDED" ? (
              <div className="flex gap-3">
                <LuCircleAlert className="h-6 w-6 text-sale shrink-0" />
                <div>
                  <p className="font-display font-medium text-lg">{t.sell.suspendedTitle}</p>
                  <p className="text-ink-soft mt-1">{t.sell.suspendedText}</p>
                </div>
              </div>
            ) : (
              <>
                {seller?.status === "REJECTED" && (
                  <div className="mb-5 rounded-[12px] bg-sale/5 border border-sale/20 p-4">
                    <p className="font-medium text-sale">{t.sell.rejectedTitle}</p>
                    <p className="text-sm text-ink-soft mt-1">{fmt(t.sell.rejectedText, { reason: seller.rejectionReason || "—" })}</p>
                  </div>
                )}
                <ApplyForm defaults={seller ? { storeName: seller.storeName, phone: seller.phone, city: seller.city, focus: seller.focus ?? undefined, description: seller.description } : {}} />
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
