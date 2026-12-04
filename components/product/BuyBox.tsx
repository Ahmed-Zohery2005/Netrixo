"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LuMinus, LuPlus } from "react-icons/lu";
import { useI18n } from "@/components/providers/I18nProvider";
import { formatPrice } from "@/lib/money";
import { useCart } from "@/lib/stores/cart";
import AddToCartButton from "./AddToCartButton";
import WishlistButton from "./WishlistButton";

type Item = { id: string; slug: string; title: string; price: number; image: string; stock: number };

export default function BuyBox({ item, wished }: { item: Item; wished: boolean }) {
  const { t, locale } = useI18n();
  const [qty, setQty] = useState(1);
  const actionsRef = useRef<HTMLDivElement>(null);
  const [barShown, setBarShown] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  // While hidden the bar must not take keyboard focus.
  useEffect(() => {
    barRef.current?.toggleAttribute("inert", !barShown);
  }, [barShown]);
  const add = useCart((s) => s.add);
  const router = useRouter();
  const out = item.stock <= 0;

  // On phones the buttons scroll away while reading the specs: bring back a slim
  // bar at the bottom once they have left the screen above.
  useEffect(() => {
    const el = actionsRef.current;
    if (!el || out) return;
    const io = new IntersectionObserver(([e]) => setBarShown(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [out]);

  // Keep the end of the page (footer) reachable above the bar.
  useEffect(() => {
    if (!barShown || window.matchMedia("(min-width: 1024px)").matches) return;
    const prev = document.body.style.paddingBottom;
    document.body.style.paddingBottom = "76px";
    document.documentElement.style.setProperty("--buybar", "76px");
    return () => {
      document.body.style.paddingBottom = prev;
      document.documentElement.style.removeProperty("--buybar");
    };
  }, [barShown]);

  return (
    <div className="space-y-3">
      {!out && (
        <div className="flex items-center gap-3">
          <span className="text-sm text-ink-soft">{t.product.quantity}</span>
          <div className="inline-flex items-center rounded-[10px] border border-line bg-white">
            <button type="button" className="h-11 w-11 grid place-items-center disabled:opacity-40" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label={t.x.home.less}>
              <LuMinus className="h-4 w-4" />
            </button>
            <span className="w-10 text-center font-display font-medium" aria-live="polite">{qty}</span>
            <button type="button" className="h-11 w-11 grid place-items-center disabled:opacity-40" onClick={() => setQty((q) => Math.min(item.stock, q + 1))} disabled={qty >= item.stock} aria-label={t.x.home.more}>
              <LuPlus className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
      <div ref={actionsRef} className="flex gap-2">
        <AddToCartButton item={item} quantity={qty} variant="full" className="flex-1" />
        <WishlistButton productId={item.id} initial={wished} />
      </div>
      {!out && (
        <button
          type="button"
          className="btn-copper w-full h-12 text-base"
          onClick={() => {
            add(item, qty);
            router.push("/checkout");
          }}
        >
          {t.product.buyNow}
        </button>
      )}
      {!out && (
        <div
          className={`lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_-12px_rgba(0,0,0,0.25)] transition-transform duration-300 motion-reduce:transition-none ${barShown ? "translate-y-0" : "translate-y-full"}`}
          ref={barRef}
          aria-hidden={!barShown}
        >
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm truncate">{item.title}</p>
              <p className="font-display font-semibold">{formatPrice(item.price, locale)}{qty > 1 && <span className="ms-1 text-sm font-normal text-ink-mute">× {qty}</span>}</p>
            </div>
            <AddToCartButton item={item} quantity={qty} variant="full" className="shrink-0" />
          </div>
        </div>
      )}
    </div>
  );
}
