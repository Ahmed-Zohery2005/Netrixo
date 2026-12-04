import type { Metadata } from "next";
import { LuMail, LuMessageCircle, LuPhone } from "react-icons/lu";
import TextPage from "@/components/TextPage";
import { getDictionary } from "@/lib/i18n/server";
import { getSettings, telHref } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.pages.contactTitle, alternates: { canonical: "/contact" } };
}

export default async function ContactPage() {
  const storeConfig = await getSettings();
  const { t } = await getDictionary();
  // Each line shows only when its value is configured; nothing is ever shown as a placeholder.
  const items = [
    storeConfig.supportWhatsapp && { icon: LuMessageCircle, label: t.pages.whatsapp, value: storeConfig.supportPhone || `+${storeConfig.supportWhatsapp}`, href: `https://wa.me/${storeConfig.supportWhatsapp}` },
    storeConfig.supportPhone && { icon: LuPhone, label: t.pages.phone, value: storeConfig.supportPhone, href: telHref(storeConfig.supportPhone) },
    storeConfig.supportEmail && { icon: LuMail, label: t.pages.email, value: storeConfig.supportEmail, href: `mailto:${storeConfig.supportEmail}` },
  ].filter((i): i is { icon: typeof LuMail; label: string; value: string; href: string } => !!i);
  return (
    <TextPage title={t.pages.contactTitle} paragraphs={[t.pages.contactText]}>
      <ul className="mt-8 grid sm:grid-cols-3 gap-3">
        {items.map((i) => (
          <li key={i.label}>
            <a href={i.href} target={i.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="panel p-5 flex flex-col gap-2 hover:border-ink/25">
              <i.icon className="h-6 w-6 text-solder" />
              <span className="text-sm text-ink-mute">{i.label}</span>
              <span className="font-medium break-all" dir="ltr">{i.value}</span>
            </a>
          </li>
        ))}
      </ul>
    </TextPage>
  );
}
