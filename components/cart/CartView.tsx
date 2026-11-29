"use client";

import Link from "next/link";
import { LuMinus, LuPlus, LuShoppingCart, LuTrash2 } from "react-icons/lu";
import { useI18n } from "@/components/providers/I18nProvider";
import { useHydrated } from "@/lib/hooks";
import { fmt } from "@/lib/i18n/format";
import { formatPrice } from "@/lib/money";
import { cartSubtotal, useCart } from "@/lib/stores/cart";

export default function CartView({ shippingFee, freeThreshold }: { shippingFee: number; freeThreshold: number }) {
  const { t, locale } = useI18n();
  const ready = useHydrated();
  const { lines, setQuantity, remove } = useCart();

  if (!ready) return <div className="h-64 panel animate-pulse" />;

  if (lines.length === 0) {
    return (
      <div className="panel p-10 text-center">
        <LuShoppingCart className="h-10 w-10 mx-auto text-ink-mute" />
        <p className="mt-4 font-display text-xl">{t.cart.empty}</p>
        <p className="mt-1 text-ink-soft">{t.cart.emptyHint}</p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/shop?group=HARDWARE" className="btn-primary">{t.nav.hardware}</Link>
          <Link href="/shop?group=STUDY" className="btn-ghost">{t.groups.STUDY}</Link>
        </div>
      </div>
    );
  }

  const subtotal = cartSubtotal(lines);
  const shipping = subtotal >= freeThreshold ? 0 : shippingFee;
  const remaining = freeThreshold - subtotal;

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
      <ul className="panel divide-y divide-line">
        {lines.map((l) => (
          <li key={l.id} className="flex gap-4 p-4">
            <Link href={`/product/${l.slug}`} className="shrink-0">
              <img src={l.image} alt="" className="h-24 w-24 rounded-[10px] object-cover border border-line" />
            </Link>
            <div className="flex-1 min-w-0">
              <Link href={`/product/${l.slug}`} className="font-medium leading-snug line-clamp-2 hover:text-brand">{l.title}</Link>
              <p className="mt-1 font-display font-semibold">{formatPrice(l.price, locale)}</p>
              <div className="mt-3 flex items-center justify-between gap-3">
                <div className="inline-flex items-center rounded-[10px] border border-line">
                  <button type="button" className="h-9 w-9 grid place-items-center disabled:opacity-40" disabled={l.quantity <= 1} onClick={() => setQuantity(l.id, l.quantity - 1)} aria-label="-">
                    <LuMinus className="h-4 w-4" />
                  </button>
                  <span className="w-9 text-center font-medium">{l.quantity}</span>
                  <button type="button" className="h-9 w-9 grid place-items-center disabled:opacity-40" disabled={l.quantity >= l.stock} onClick={() => setQuantity(l.id, l.quantity + 1)} aria-label="+">
                    <LuPlus className="h-4 w-4" />
                  </button>
                </div>
                <button type="button" onClick={() => remove(l.id)} className="inline-flex items-center gap-1.5 text-sm text-ink-mute hover:text-sale">
                  <LuTrash2 className="h-4 w-4" /> {t.cart.remove}
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside className="panel p-5 lg:sticky lg:top-44">
        <dl className="space-y-2.5 text-[15px]">
          <div className="flex justify-between"><dt className="text-ink-soft">{t.cart.subtotal}</dt><dd className="font-medium">{formatPrice(subtotal, locale)}</dd></div>
          <div className="flex justify-between"><dt className="text-ink-soft">{t.cart.shipping}</dt><dd className="font-medium">{shipping === 0 ? t.cart.free : formatPrice(shipping, locale)}</dd></div>
          <div className="flex justify-between pt-3 border-t border-line text-lg"><dt className="font-display font-medium">{t.cart.total}</dt><dd className="font-display font-semibold">{formatPrice(subtotal + shipping, locale)}</dd></div>
        </dl>
        <p className="mt-4 text-sm rounded-[10px] bg-paper p-3 text-ink-soft">
          {remaining > 0 ? fmt(t.cart.freeShippingHint, { amount: formatPrice(remaining, locale) }) : t.cart.freeShippingReached}
        </p>
        <Link href="/checkout" className="btn-primary w-full mt-4 h-12 text-base">{t.cart.checkout}</Link>
        <Link href="/shop" className="btn-ghost w-full mt-2">{t.cart.continue}</Link>
      </aside>
    </div>
  );
}
