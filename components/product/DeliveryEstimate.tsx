"use client";

import { useEffect, useState } from "react";
import { LuTruck } from "react-icons/lu";
import GovernorateOptions from "@/components/GovernorateOptions";
import { useI18n } from "@/components/providers/I18nProvider";
import { GOVERNORATES, isServed, SHIP_GOV_KEY } from "@/lib/governorates";
import { formatPrice } from "@/lib/money";
import { fmt } from "@/lib/i18n/format";

/**
 * Delivery line on the product page. Shows the real fee for the visitor's
 * governorate, using the same saved choice as the cart and checkout.
 */
export default function DeliveryEstimate({ shippingFee, freeThreshold, rates }: { shippingFee: number; freeThreshold: number; rates: Record<string, number> }) {
  const { t, locale } = useI18n();
  const [gov, setGov] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SHIP_GOV_KEY);
      if (saved && GOVERNORATES.includes(saved as (typeof GOVERNORATES)[number])) setGov(saved);
    } catch {}
  }, []);

  const pick = (value: string) => {
    setGov(value);
    try {
      value ? localStorage.setItem(SHIP_GOV_KEY, value) : localStorage.removeItem(SHIP_GOV_KEY);
    } catch {}
  };

  const fee = gov && typeof rates[gov] === "number" ? rates[gov] : shippingFee;

  return (
    <li className="flex items-start gap-3 p-3.5 text-[15px]">
      <LuTruck className="h-5 w-5 text-copper shrink-0 mt-0.5" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <label htmlFor="pdp-gov">{t.x.orderx.shipTo}</label>
          <select
            id="pdp-gov"
            value={gov}
            onChange={(e) => pick(e.target.value)}
            className="field h-10 w-auto py-0 text-sm"
          >
            <option value="">{t.checkout.chooseGovernorate}</option>
            <GovernorateOptions />
          </select>
          {gov && isServed(gov) && <b className="font-display font-semibold">{fee === 0 ? t.cart.free : formatPrice(fee, locale)}</b>}
        </div>
        <p className="mt-1 text-sm text-ink-mute">
          {gov && !isServed(gov) ? <span className="text-copper-dark">{t.x.orderx.otherGov}</span> : t.product.delivery}
          {freeThreshold > 0 && (!gov || isServed(gov)) && <> · {fmt(t.x.orderx.freeFrom, { amount: formatPrice(freeThreshold, locale) })}</>}
        </p>
      </div>
    </li>
  );
}
