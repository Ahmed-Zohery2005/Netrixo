"use client";

import Link from "next/link";
import { useState } from "react";
import CardCartControl from "@/components/product/CardCartControl";
import { useI18n } from "@/components/providers/I18nProvider";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

export type Spot = { x: number; y: number; id: string; slug: string; title: string; label: string; price: number; image: string; stock: number };

/**
 * Bench photo with its parts labelled. Every label is a real button (part name and price, 44px tall);
 * tapping it opens the part with an add-to-cart control. No bare dots.
 */
export default function HeroHotspots({ image, alt, spots, hint }: { image: string; alt: string; spots: Spot[]; hint: string }) {
  const { locale } = useI18n();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <figure className="relative m-0 overflow-hidden rounded-[14px] aspect-[3/2] bg-solder-deep">
      <img src={image} alt={alt} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
      {spots.map((s) => {
        const right = s.x > 55;
        const below = s.y < 50;
        const shown = open === s.id;
        const pos = { top: `${s.y}%`, ...(right ? { right: `${100 - s.x}%` } : { left: `${s.x}%` }) };
        return (
          <div key={s.id} className={cn("absolute -translate-y-1/2", shown && "z-10")} style={pos}>
            <button
              type="button"
              aria-expanded={shown}
              onClick={() => setOpen(shown ? null : s.id)}
              className="flex min-h-11 items-center gap-2 rounded-full bg-ink/85 ps-3 pe-3 text-xs text-white ring-2 ring-white/80 backdrop-blur-sm hover:bg-ink"
            >
              <span className="mono font-medium whitespace-nowrap" dir="ltr">{s.label}</span>
              <b className="font-semibold whitespace-nowrap text-copper-light">{formatPrice(s.price, locale)}</b>
            </button>
            {shown && (
              <div className={cn("absolute w-56 rounded-[12px] bg-white p-3 text-ink shadow-xl", right ? "right-0" : "left-0", below ? "top-full mt-2" : "bottom-full mb-2")}>
                <Link href={`/product/${s.slug}`} className="block text-sm font-medium leading-snug hover:text-brand">{s.title}</Link>
                <CardCartControl item={{ id: s.id, slug: s.slug, title: s.title, price: s.price, image: s.image, stock: s.stock }} className="mt-2.5 w-full" />
              </div>
            )}
          </div>
        );
      })}
      <figcaption className="absolute bottom-3 start-3 rounded-[10px] bg-white px-3 py-2 text-[13px] text-ink">{hint}</figcaption>
    </figure>
  );
}
