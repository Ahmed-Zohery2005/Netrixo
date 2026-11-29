import Link from "next/link";
import { fmt } from "@/lib/i18n/format";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import type { Locale } from "@/lib/i18n/config";
import type { CardProduct } from "@/lib/queries";
import { discountPercent } from "@/lib/utils";
import AddToCartButton from "./AddToCartButton";
import Price from "./Price";
import Stars from "./Stars";

export default function ProductCard({ p, locale, t }: { p: CardProduct; locale: Locale; t: Dictionary }) {
  const off = discountPercent(p.price, p.compareAtPrice);
  const out = p.stock <= 0;
  return (
    <article className="group relative flex flex-col bg-white rounded-card border border-line overflow-hidden hover:border-ink/25 transition-colors">
      <Link href={`/product/${p.slug}`} className="relative block aspect-square overflow-hidden" tabIndex={-1} aria-hidden>
        <img
          src={p.image}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
        {off > 0 && (
          <span className="absolute top-2.5 start-2.5 badge bg-sale text-white">{fmt(t.common.off, { percent: off })}</span>
        )}
        {out && <span className="absolute inset-x-0 bottom-0 bg-ink/75 text-white text-center text-sm py-1.5">{t.common.outOfStock}</span>}
      </Link>
      <div className="flex flex-1 flex-col p-3.5 gap-1.5">
        <p className="text-xs text-ink-mute truncate">{p.category}</p>
        <h3 className="text-[15px] leading-snug font-medium text-ink line-clamp-2 min-h-[2.6em]">
          <Link href={`/product/${p.slug}`} className="after:absolute after:inset-0 after:content-[''] focus:outline-none">
            {p.title}
          </Link>
        </h3>
        {p.ratingCount > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-ink-mute">
            <Stars value={p.rating} /> ({p.ratingCount})
          </div>
        )}
        <div className="mt-auto pt-2 flex items-end justify-between gap-2">
          <Price price={p.price} compareAt={p.compareAtPrice} locale={locale} />
          <div className="relative z-10">
            <AddToCartButton item={{ id: p.id, slug: p.slug, title: p.title, price: p.price, image: p.image, stock: p.stock }} />
          </div>
        </div>
        {p.store && <p className="text-xs text-ink-mute truncate">{fmt(t.common.soldBy, { store: p.store })}</p>}
      </div>
    </article>
  );
}
