"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LuMinus, LuPlus } from "react-icons/lu";
import { useI18n } from "@/components/providers/I18nProvider";
import { useCart } from "@/lib/stores/cart";
import AddToCartButton from "./AddToCartButton";
import WishlistButton from "./WishlistButton";

type Item = { id: string; slug: string; title: string; price: number; image: string; stock: number };

export default function BuyBox({ item, wished }: { item: Item; wished: boolean }) {
  const { t } = useI18n();
  const [qty, setQty] = useState(1);
  const add = useCart((s) => s.add);
  const router = useRouter();
  const out = item.stock <= 0;

  return (
    <div className="space-y-3">
      {!out && (
        <div className="flex items-center gap-3">
          <span className="text-sm text-ink-soft">{t.product.quantity}</span>
          <div className="inline-flex items-center rounded-[10px] border border-line bg-white">
            <button type="button" className="h-11 w-11 grid place-items-center disabled:opacity-40" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="-">
              <LuMinus className="h-4 w-4" />
            </button>
            <span className="w-10 text-center font-display font-medium" aria-live="polite">{qty}</span>
            <button type="button" className="h-11 w-11 grid place-items-center disabled:opacity-40" onClick={() => setQty((q) => Math.min(item.stock, q + 1))} disabled={qty >= item.stock} aria-label="+">
              <LuPlus className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
      <div className="flex gap-2">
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
    </div>
  );
}
