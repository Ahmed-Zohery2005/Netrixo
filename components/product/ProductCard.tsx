import Link from "next/link";
import { fmt } from "@/lib/i18n/format";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import type { Locale } from "@/lib/i18n/config";
import type { CardProduct } from "@/lib/queries";
import { cn, discountPercent } from "@/lib/utils";
import CardCartControl from "./CardCartControl";
import Price from "./Price";
import Stars from "./Stars";

export function StockLine({ stock, t }: { stock: number; t: Dictionary }) {
  const h = t.x.home;
  if (stock <= 0) return <span className="text-xs font-medium text-ink-mute">{h.outOfStock}</span>;
  const low = stock <= 5;
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", low ? "text-copper-dark" : "text-ok")}>
      <span className={cn("h-1.5 w-1.5 rounded-full", low ? "bg-copper" : "bg-ok")} aria-hidden />
      {fmt(low ? h.lowStock : h.inStock, { count: stock })}
    </span>
  );
}

export default function ProductCard({ p, locale, t }: { p: CardProduct; locale: Locale; t: Dictionary }) {
  const off = discountPercent(p.price, p.compareAtPrice);
  const out = p.stock <= 0;
  const hardware = p.group === "HARDWARE";
  return (
    <article className="group relative flex flex-col bg-white rounded-[14px] border border-line overflow-hidden hover:border-brand/40 transition-colors">
      <Link href={`/product/${p.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-paper" tabIndex={-1} aria-hidden>
        <img src={p.image} alt="" loading="lazy" className={cn("h-full w-full object-cover", out && "opacity-60")} />
        {out ? (
          // Something that can't be bought right now is marked "coming soon", never shown as if it were on the shelf.
          <span className="absolute top-2.5 start-2.5 badge bg-copper-tint text-copper-dark">{t.x.soon.title}</span>
        ) : p.used ? (
          <span className="absolute top-2.5 start-2.5 badge bg-ink text-white">{t.x.condition.usedBadge}</span>
        ) : (
          off > 0 && <span className="absolute top-2.5 start-2.5 badge bg-sale text-white">{fmt(t.common.off, { percent: off })}</span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-3.5 gap-1">
        {hardware && p.sku ? (
          <span className="mono text-[11px] text-ink-mute truncate" dir="ltr">{p.sku}</span>
        ) : (
          <span className="text-[11px] text-ink-mute truncate">{p.category}</span>
        )}
        <h3 className="text-[15px] leading-snug font-medium text-ink line-clamp-2">
          <Link href={`/product/${p.slug}`} className="after:absolute after:inset-0 after:content-[''] focus:outline-none">
            {p.title}
          </Link>
        </h3>
        {hardware && p.spec.length > 0 && (
          <p className="text-xs text-ink-mute line-clamp-1">
            {p.spec.map((v, i) => (
              <span key={i}>{i > 0 && (locale === "ar" ? "، " : ", ")}<bdi>{v}</bdi></span>
            ))}
          </p>
        )}
        {!hardware && p.ratingCount > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-ink-mute">
            <Stars value={p.rating} /> ({p.ratingCount})
          </div>
        )}
        {hardware && <StockLine stock={p.stock} t={t} />}
        {p.store && <p className="text-xs text-ink-mute truncate">{fmt(t.common.soldBy, { store: p.store })}</p>}
        <div className="mt-auto pt-2">
          <Price price={p.price} compareAt={p.compareAtPrice} locale={locale} />
        </div>
        <CardCartControl
          item={{ id: p.id, slug: p.slug, title: p.title, price: p.price, image: p.image, stock: p.stock }}
          className="relative z-10 mt-2 w-full"
        />
      </div>
    </article>
  );
}
