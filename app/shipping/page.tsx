import type { Metadata } from "next";
import TextPage from "@/components/TextPage";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { formatPrice } from "@/lib/money";
import { getSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.pages.shippingTitle, alternates: { canonical: "/shipping" } };
}

export default async function Page() {
  const storeConfig = await getSettings();
  const { t, locale } = await getDictionary();
  const vars = { fee: formatPrice(storeConfig.shippingFee, locale), threshold: formatPrice(storeConfig.freeShippingThreshold, locale) };
  return <TextPage title={t.pages.shippingTitle} paragraphs={t.pages.shippingBody.map((p) => fmt(p, vars))} />;
}
