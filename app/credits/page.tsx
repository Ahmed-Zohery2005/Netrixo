import type { Metadata } from "next";
import Link from "next/link";
import TextPage from "@/components/TextPage";
import { productText } from "@/lib/catalog";
import { authorName, photoCredits, UNSPLASH_LICENSE } from "@/lib/credits";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.pages.creditsTitle, alternates: { canonical: "/credits" } };
}

export default async function CreditsPage() {
  const { t, locale } = await getDictionary();
  const products = await prisma.product.findMany({
    where: { mainImage: { in: photoCredits.map((c) => `/img/photos/${c.file}`) } },
    select: { slug: true, title: true, translations: true, mainImage: true },
  });
  return (
    <TextPage title={t.pages.creditsTitle} paragraphs={[t.x.legal.photoCreditsText]}>
      <p className="mt-4 text-sm">
        <a href={UNSPLASH_LICENSE} className="link" target="_blank" rel="noopener noreferrer">Unsplash License</a>
      </p>
      <ul className="mt-6 grid sm:grid-cols-2 gap-3">
        {photoCredits.map((c) => {
          const used = products.filter((p) => p.mainImage === `/img/photos/${c.file}`);
          return (
            <li key={c.file} className="panel p-3 flex gap-3">
              <img src={`/img/photos/${c.file}`} alt="" loading="lazy" className="h-16 w-16 rounded-lg object-cover border border-line shrink-0" />
              <div className="min-w-0 text-sm">
                <p dir="ltr" className="truncate">
                  <a href={c.photo} className="link" target="_blank" rel="noopener noreferrer">Photo</a> by{" "}
                  <a href={c.author} className="link" target="_blank" rel="noopener noreferrer">{authorName(c.author)}</a>
                </p>
                {used.map((p) => (
                  <Link key={p.slug} href={`/product/${p.slug}`} className="block truncate text-ink-mute hover:text-ink">{productText(p, locale).title}</Link>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </TextPage>
  );
}
