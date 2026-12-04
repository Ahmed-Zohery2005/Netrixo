import type { Metadata } from "next";
import Link from "next/link";
import TextPage from "@/components/TextPage";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { formatPrice } from "@/lib/money";
import { getSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.pages.faqTitle, alternates: { canonical: "/help" } };
}

export default async function HelpPage() {
  const storeConfig = await getSettings();
  const { t, locale } = await getDictionary();
  const vars = { fee: formatPrice(storeConfig.shippingFee, locale), threshold: formatPrice(storeConfig.freeShippingThreshold, locale) };
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: t.pages.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: fmt(f.a, vars) } })),
  };
  return (
    <TextPage title={t.pages.faqTitle}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mt-6 panel divide-y divide-line">
        {t.pages.faq.map((f) => (
          <details key={f.q} className="group p-5">
            <summary className="cursor-pointer list-none flex items-center justify-between gap-4 font-display font-medium text-[17px]">
              {f.q}
              <span className="text-ink-mute transition-transform group-open:rotate-45 text-2xl leading-none">+</span>
            </summary>
            <p className="mt-3 text-ink-soft leading-7">{fmt(f.a, vars)}</p>
          </details>
        ))}
      </div>
      <p className="mt-6 text-ink-soft">
        <Link href="/contact" className="link">{t.footer.contact}</Link>
      </p>
    </TextPage>
  );
}
