"use client";

import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import { LuPlus } from "react-icons/lu";
import { useI18n } from "@/components/providers/I18nProvider";
import { formatPrice } from "@/lib/money";
import { useCart } from "@/lib/stores/cart";
import { cn } from "@/lib/utils";

export type Spot = { x: number; y: number; id: string; slug: string; title: string; label: string; price: number; image: string; stock: number };

/** Photo with tappable parts: each dot opens the part's name and price with an add-to-cart button. */
export default function HeroHotspots({ image, alt, spots, hint }: { image: string; alt: string; spots: Spot[]; hint: string }) {
  const { t, locale } = useI18n();
  const add = useCart((s) => s.add);
  const [open, setOpen] = useState<string | null>(null);
  return (
    <figure className="relative m-0 overflow-hidden rounded-[14px] aspect-[3/2] bg-solder-deep">
      <img src={image} alt={alt} className="absolute inset-0 h-full w-full object-cover" fetchPriority="high" />
      {spots.map((s) => {
        const right = s.x > 55;
        const shown = open === s.id;
        return (
          <div key={s.id}>
            <button
              type="button"
              className="hotspot focus-visible:outline-copper"
              style={{ left: `${s.x}%`, top: `${s.y}%` }}
              aria-label={`${s.title} — ${formatPrice(s.price, locale)}`}
              aria-expanded={shown}
              onClick={() => setOpen(shown ? null : s.id)}
            />
            <div
              className={cn(
                "absolute -translate-y-1/2 items-center gap-2.5 rounded-[8px] bg-ink/90 text-white text-xs ps-2.5 pe-1 py-1",
                shown ? "flex" : "hidden lg:flex"
              )}
              style={right ? { right: `${100 - s.x + 3}%`, top: `${s.y}%` } : { left: `${s.x + 3}%`, top: `${s.y}%` }}
            >
              <Link href={`/product/${s.slug}`} className="mono font-medium whitespace-nowrap hover:underline" dir="ltr">{s.label}</Link>
              <b className="text-copper-light font-semibold whitespace-nowrap">{formatPrice(s.price, locale)}</b>
              <button
                type="button"
                disabled={s.stock <= 0}
                onClick={() => {
                  add({ id: s.id, slug: s.slug, title: s.title, price: s.price, image: s.image, stock: s.stock });
                  toast.success(t.common.added);
                }}
                aria-label={`${t.common.addToCart}: ${s.title}`}
                className="h-8 w-8 rounded-[6px] bg-copper text-[#1A0F05] grid place-items-center hover:bg-copper-light disabled:opacity-40"
              >
                <LuPlus className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
      <figcaption className="absolute bottom-4 start-4 flex items-center gap-2.5 rounded-[10px] bg-white text-ink text-[13px] px-3.5 py-2.5">
        <span className="h-2 w-2 rounded-full bg-copper" aria-hidden />
        {hint}
      </figcaption>
    </figure>
  );
}
