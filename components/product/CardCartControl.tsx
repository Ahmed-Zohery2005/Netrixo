"use client";

import toast from "react-hot-toast";
import { LuMinus, LuPlus, LuShoppingCart, LuTrash2 } from "react-icons/lu";
import { useI18n } from "@/components/providers/I18nProvider";
import { useHydrated } from "@/lib/hooks";
import { useCart } from "@/lib/stores/cart";
import { cn } from "@/lib/utils";

type Item = { id: string; slug: string; title: string; price: number; image: string; stock: number };

/**
 * The add-to-cart control on product cards. A labelled button until the item is in the cart;
 * after that, the quantity stepper takes its place, so no stepper is ever shown for something not added.
 */
export default function CardCartControl({ item, tone = "light", className }: { item: Item; tone?: "light" | "dark"; className?: string }) {
  const { t } = useI18n();
  const ready = useHydrated();
  const line = useCart((s) => s.lines.find((l) => l.id === item.id));
  const add = useCart((s) => s.add);
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);
  const out = item.stock <= 0;
  const qty = ready ? line?.quantity ?? 0 : 0;

  if (qty > 0) {
    return (
      <div
        className={cn("flex h-10 items-center justify-between rounded-[10px] border", tone === "dark" ? "border-white/25 text-white" : "border-brand/30 text-brand", className)}
        role="group"
        aria-label={`${t.product.quantity}: ${item.title}`}
      >
        <button
          type="button"
          className="grid h-10 w-10 place-items-center"
          onClick={() => (qty <= 1 ? remove(item.id) : setQuantity(item.id, qty - 1))}
          aria-label={qty <= 1 ? `${t.cart.remove}: ${item.title}` : `${t.x.home.less}: ${item.title}`}
        >
          {qty <= 1 ? <LuTrash2 className="h-4 w-4" /> : <LuMinus className="h-4 w-4" />}
        </button>
        <span className="font-display font-semibold" aria-live="polite">{qty}</span>
        <button
          type="button"
          className="grid h-10 w-10 place-items-center disabled:opacity-40"
          onClick={() => setQuantity(item.id, qty + 1)}
          disabled={qty >= item.stock}
          aria-label={`${t.x.home.more}: ${item.title}`}
        >
          <LuPlus className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={out}
      onClick={() => {
        add(item, 1);
        toast.success(t.common.added);
      }}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-3 text-sm font-medium transition-colors disabled:cursor-not-allowed",
        tone === "dark" ? "bg-copper-light text-[#1A0F05] hover:bg-copper disabled:bg-white/15 disabled:text-white/60" : "bg-brand text-white hover:bg-brand-dark disabled:bg-line disabled:text-ink-mute",
        className
      )}
    >
      <LuShoppingCart className="h-4 w-4 shrink-0" aria-hidden />
      {out ? t.common.outOfStock : t.common.addToCart}
    </button>
  );
}
