import type { Metadata } from "next";
import ComingSoon from "@/components/ComingSoon";
import { getDictionary } from "@/lib/i18n/server";
import { getSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const [{ t }, s] = await Promise.all([getDictionary(), getSettings()]);
  if (!s.servicesEnabled) return { title: t.x.soon.title, robots: { index: false } };
  return { title: t.x.services.nav };
}

export default async function ServicesPage() {
  const [{ t }, s] = await Promise.all([getDictionary(), getSettings()]);
  if (!s.servicesEnabled) return <ComingSoon />;
  return (
    <div className="container py-12">
      <h1 className="font-display text-3xl font-semibold">{t.x.services.nav}</h1>
    </div>
  );
}
