import Link from "next/link";
import { getDictionary } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t } = await getDictionary();
  return (
    <div className="container py-20 text-center">
      <p className="font-display text-7xl font-semibold text-solder">404</p>
      <h1 className="mt-4 font-display text-2xl font-semibold">{t.errors.notFoundTitle}</h1>
      <p className="mt-2 text-ink-soft">{t.errors.notFoundText}</p>
      <div className="mt-6 flex justify-center gap-2">
        <Link href="/" className="btn-primary">{t.common.home}</Link>
        <Link href="/shop" className="btn-ghost">{t.common.shop}</Link>
      </div>
    </div>
  );
}
