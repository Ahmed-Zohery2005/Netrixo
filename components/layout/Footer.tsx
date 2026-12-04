import Link from "next/link";
import { LuMail, LuMessageCircle, LuPhone } from "react-icons/lu";
import FooterGroup from "./FooterGroup";
import Logo from "@/components/Logo";
import { categoryName } from "@/lib/catalog";
import { getDictionary } from "@/lib/i18n/server";
import { getCategories } from "@/lib/queries";
import { groupOpen } from "@/lib/sections";
import { getSettings, telHref } from "@/lib/settings";

export default async function Footer() {
  const storeConfig = await getSettings();
  const [{ t, locale }, categories] = await Promise.all([getDictionary(), getCategories()]);
  const top = (g: "HARDWARE" | "STUDY" | "STYLE", n: number) =>
    groupOpen(storeConfig, g) ? categories.filter((c) => c.group === g && !c.parentId).slice(0, n) : [];
  const hwLinks = top("HARDWARE", 7);
  const shopLinks = [...top("STUDY", 4), ...top("STYLE", 3)];
  const year = new Date().getFullYear();
  const linkCls = "inline-block py-1 md:py-0 text-white/70 hover:text-white text-[15px]";

  return (
    <footer className="bg-solder-deep text-white mt-20">
      <div className="container py-10 md:py-14 grid gap-0 md:gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-sm pb-6 md:pb-0">
          <Logo tone="light" />
          <p className="mt-4 text-white/70 text-[15px] leading-7">{t.footer.about}</p>
          {(storeConfig.supportWhatsapp || storeConfig.supportPhone || storeConfig.supportEmail) && (
            <ul className="mt-6 space-y-2.5 text-[15px]">
              {storeConfig.supportWhatsapp && (
                <li>
                  <a href={`https://wa.me/${storeConfig.supportWhatsapp}`} className="inline-flex items-center gap-2 py-1.5 text-white/80 hover:text-white" target="_blank" rel="noopener noreferrer">
                    <LuMessageCircle className="h-4 w-4 text-copper-light" /> {t.pages.whatsapp}
                  </a>
                </li>
              )}
              {storeConfig.supportPhone && (
                <li>
                  <a href={telHref(storeConfig.supportPhone)} className="inline-flex items-center gap-2 py-1.5 text-white/80 hover:text-white" dir="ltr">
                    <LuPhone className="h-4 w-4 text-copper-light" /> {storeConfig.supportPhone}
                  </a>
                </li>
              )}
              {storeConfig.supportEmail && (
                <li>
                  <a href={`mailto:${storeConfig.supportEmail}`} className="inline-flex items-center gap-2 py-1.5 text-white/80 hover:text-white break-all">
                    <LuMail className="h-4 w-4 shrink-0 text-copper-light" /> {storeConfig.supportEmail}
                  </a>
                </li>
              )}
            </ul>
          )}
        </div>

        {hwLinks.length > 0 && <FooterGroup title={t.nav.hardware}>
          <ul className="mt-1 md:mt-4 space-y-1.5 md:space-y-2.5">
            {hwLinks.map((c) => (
              <li key={c.id}><Link href={`/shop?category=${c.slug}`} className={linkCls}>{categoryName(c, locale)}</Link></li>
            ))}
          </ul>
        </FooterGroup>}

        {shopLinks.length > 0 && <FooterGroup title={t.footer.shop}>
          <ul className="mt-1 md:mt-4 space-y-1.5 md:space-y-2.5">
            {shopLinks.map((c) => (
              <li key={c.id}><Link href={`/shop?category=${c.slug}`} className={linkCls}>{categoryName(c, locale)}</Link></li>
            ))}
          </ul>
        </FooterGroup>}

        <FooterGroup title={t.footer.support}>
          <ul className="mt-1 md:mt-4 space-y-1.5 md:space-y-2.5">
            {storeConfig.servicesEnabled && <li><Link href="/services" className={linkCls}>{t.x.services.nav}</Link></li>}
            <li><Link href="/about" className={linkCls}>{t.footer.aboutUs}</Link></li>
            <li><Link href="/contact" className={linkCls}>{t.footer.contact}</Link></li>
            <li><Link href="/help" className={linkCls}>{t.footer.faq}</Link></li>
            <li><Link href="/shipping" className={linkCls}>{t.footer.shipping}</Link></li>
            <li><Link href="/track" className={linkCls}>{t.nav.trackOrder}</Link></li>
            {storeConfig.tradersEnabled && <li><Link href="/sell" className={linkCls}>{t.nav.sellOnNetrixo}</Link></li>}
            {storeConfig.tradersEnabled && <li><Link href="/deliver" className={linkCls}>{t.nav.deliverWithUs}</Link></li>}
            <li><Link href="/terms" className={linkCls}>{t.footer.terms}</Link></li>
            <li><Link href="/privacy" className={linkCls}>{t.footer.privacy}</Link></li>
            <li><Link href="/credits" className={linkCls}>{t.footer.credits}</Link></li>
          </ul>
        </FooterGroup>
      </div>
      <div className="border-t border-white/10">
        <div className="container py-5 flex flex-col sm:flex-row gap-2 items-center justify-between text-sm text-white/60">
          <p>© {year} Netrixo. {t.footer.rights}</p>
          <p>{t.footer.payments}</p>
        </div>
      </div>
    </footer>
  );
}
