import type { Metadata } from "next";
import Link from "next/link";
import TextPage from "@/components/TextPage";
import { productText } from "@/lib/catalog";
import { CC_BY_SA, imageCredits } from "@/lib/credits";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.pages.creditsTitle };
}

export default async function CreditsPage() {
  const { t, locale } = await getDictionary();
  const products = await prisma.product.findMany({
    where: { slug: { in: imageCredits.flatMap((c) => c.slugs) } },
    select: { slug: true, title: true, translations: true },
  });
  return (
    <TextPage title={t.pages.creditsTitle} paragraphs={[t.pages.creditsText]}>
      <ul className="mt-8 space-y-4">
        {imageCredits.map((c) => (
          <li key={c.owner} className="panel p-5">
            <p className="font-display font-medium text-lg" dir="ltr">
              © {c.owner} — <a href={c.url} className="link" target="_blank" rel="noopener noreferrer">{c.source}</a> —{" "}
              <a href={CC_BY_SA} className="link" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>
            </p>
            <p className="mt-2 text-sm text-ink-mute">{t.pages.creditsProducts}</p>
            <ul className="mt-1 flex flex-wrap gap-2">
              {products.filter((p) => c.slugs.includes(p.slug)).map((p) => (
                <li key={p.slug}>
                  <Link href={`/product/${p.slug}`} className="chip border-line bg-paper hover:border-ink/30 text-sm">{productText(p, locale).title}</Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </TextPage>
  );
}
