"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LuMinus, LuPlus, LuShoppingCart, LuTrash2 } from "react-icons/lu";
import GovernorateOptions from "@/components/GovernorateOptions";
import { useI18n } from "@/components/providers/I18nProvider";
import { useHydrated } from "@/lib/hooks";
import { fmt } from "@/lib/i18n/format";
import { formatPrice } from "@/lib/money";
import { cartSubtotal, useCart } from "@/lib/stores/cart";
import { GOVERNORATES, isServed, SHIP_GOV_KEY } from "@/lib/governorates";

export default function CartView({
  shippingFee, freeThreshold, rates,
}: {
  shippingFee: number;
  freeThreshold: number;
  rates: Record<string, number>;
}) {
  const { t, locale } = useI18n();
  const ready = useHydrated();
  const { lines, setQuantity, remove } = useCart();
  // Delivery is the number people decide on, so it belongs here rather than
  // appearing as a surprise on the last screen. The choice carries to checkout.
  const [gov, setGov] = useState("");
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SHIP_GOV_KEY);
      if (saved && GOVERNORATES.includes(saved as (typeof GOVERNORATES)[number])) setGov(saved);
    } catch {}
  }, []);
  function pickGov(value: string) {
    setGov(value);
    try { value ? localStorage.setItem(SHIP_GOV_KEY, value) : localStorage.removeItem(SHIP_GOV_KEY); } catch {}
  }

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
  const rate = gov && typeof rates[gov] === "number" ? rates[gov] : shippingFee;
  const freeNow = freeThreshold > 0 && subtotal >= freeThreshold;
  const shipping = subtotal <= 0 ? 0 : freeNow ? 0 : rate;
  const remaining = freeThreshold - subtotal;
  // The fee is only shown once a governorate is chosen (or the order already ships free).
  const shipKnown = !!gov || shipping === 0;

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
              <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <div className="inline-flex items-center rounded-[10px] border border-line">
                  <button type="button" className="h-9 w-9 grid place-items-center disabled:opacity-40" disabled={l.quantity <= 1} onClick={() => setQuantity(l.id, l.quantity - 1)} aria-label={`${t.x.home.less}: ${l.title}`}>
                    <LuMinus className="h-4 w-4" />
                  </button>
                  <span className="w-9 text-center font-medium" aria-live="polite">{l.quantity}</span>
                  <button type="button" className="h-9 w-9 grid place-items-center disabled:opacity-40" disabled={l.quantity >= l.stock} onClick={() => setQuantity(l.id, l.quantity + 1)} aria-label={`${t.x.home.more}: ${l.title}`}>
                    <LuPlus className="h-4 w-4" />
                  </button>
                </div>
                <button type="button" onClick={() => remove(l.id)} className="inline-flex items-center gap-1.5 min-h-10 px-2 -me-2 rounded-lg text-sm text-ink-mute hover:text-sale">
                  <LuTrash2 className="h-4 w-4" /> {t.cart.remove}
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside className="panel p-5 lg:sticky lg:top-[calc(var(--hdr,164px)+12px)] lg:transition-[top] lg:duration-300">
        <dl className="space-y-2.5 text-[15px]">
          <div className="flex justify-between"><dt className="text-ink-soft">{t.cart.subtotal}</dt><dd className="font-medium">{formatPrice(subtotal, locale)}</dd></div>
          <div className="flex justify-between">
            <dt className="text-ink-soft">{t.cart.shipping}</dt>
            <dd className="font-medium">{shipKnown ? (shipping === 0 ? t.cart.free : formatPrice(shipping, locale)) : <span className="text-sm font-normal text-ink-mute">{t.x.orderx.shipAfterGov}</span>}</dd>
          </div>
          <div className="pt-1">
            <label className="label text-xs" htmlFor="cart-gov">{t.x.orderx.shipTo}</label>
            <select id="cart-gov" value={gov} onChange={(e) => pickGov(e.target.value)} className="field h-10">
              <option value="">{t.checkout.chooseGovernorate}</option>
              <GovernorateOptions />
            </select>
            {gov && !isServed(gov) && <p className="text-xs text-copper-dark mt-1">{t.x.orderx.otherGov}</p>}
          </div>
          <div className="flex justify-between pt-3 border-t border-line text-lg"><dt className="font-display font-medium">{t.cart.total}</dt><dd className="font-display font-semibold">{formatPrice(subtotal + (shipKnown ? shipping : 0), locale)}{!shipKnown && <span className="ms-1 text-sm font-normal text-ink-mute">+ {t.cart.shipping}</span>}</dd></div>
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
