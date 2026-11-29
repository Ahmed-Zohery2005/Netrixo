"use client";

import { useActionState } from "react";
import { updateStore, type SellerFormState } from "@/app/actions/seller";
import { useI18n } from "@/components/providers/I18nProvider";
import { GOVERNORATES } from "@/lib/governorates";

export default function StoreSettingsForm({ v }: { v: { storeName: string; phone: string; city: string; description: string; logo: string; slug: string; governorate: string; pickupAddress: string; payoutMethod: string; payoutDetails: string } }) {
  const { t } = useI18n();
  const s2 = t.x.seller2;
  const [state, action, pending] = useActionState<SellerFormState, FormData>(updateStore, {});
  return (
    <form action={action} className="panel p-5 grid sm:grid-cols-2 gap-4 max-w-3xl">
      <div className="sm:col-span-2">
        <label className="label" htmlFor="storeName">{t.sell.storeName}</label>
        <input id="storeName" name="storeName" defaultValue={v.storeName} required className="field h-11" />
        <p className="mt-1 text-xs text-ink-mute" dir="ltr">/store/{v.slug}</p>
      </div>
      <div>
        <label className="label" htmlFor="phone">{t.sell.storePhone}</label>
        <input id="phone" name="phone" defaultValue={v.phone} dir="ltr" required className="field h-11 text-start" />
      </div>
      <div>
        <label className="label" htmlFor="city">{t.sell.storeCity}</label>
        <input id="city" name="city" defaultValue={v.city} required className="field h-11" />
      </div>
      <div>
        <label className="label" htmlFor="governorate">{s2.governorate}</label>
        <select id="governorate" name="governorate" defaultValue={v.governorate} className="field h-11">
          <option value="">—</option>
          {GOVERNORATES.map((g, i) => <option key={g} value={g}>{t.governorates[i] ?? g}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="payoutMethod">{s2.payoutMethod}</label>
        <select id="payoutMethod" name="payoutMethod" defaultValue={v.payoutMethod} className="field h-11">
          <option value="">—</option>
          {(["INSTAPAY", "WALLET", "BANK", "CASH"] as const).map((m) => <option key={m} value={m}>{t.x.finance.methods[m]}</option>)}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="pickupAddress">{s2.pickupAddress}</label>
        <textarea id="pickupAddress" name="pickupAddress" rows={2} defaultValue={v.pickupAddress} className="field" />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="payoutDetails">{s2.payoutDetails}</label>
        <input id="payoutDetails" name="payoutDetails" defaultValue={v.payoutDetails} dir="ltr" className="field h-11 text-start" />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="logo">{t.dashboard.logo} <span className="text-ink-mute">({t.common.optional})</span></label>
        <input id="logo" name="logo" defaultValue={v.logo} dir="ltr" className="field h-11 text-start" placeholder="https://" />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="description">{t.sell.storeDescription}</label>
        <textarea id="description" name="description" rows={4} defaultValue={v.description} className="field" />
      </div>
      {state.error && <p className="sm:col-span-2 text-sm text-sale">{state.error}</p>}
      {state.ok && <p className="sm:col-span-2 text-sm text-ok">{t.dashboard.storeSaved}</p>}
      <div className="sm:col-span-2"><button className="btn-primary" disabled={pending}>{pending ? t.common.saving : t.common.save}</button></div>
    </form>
  );
}
