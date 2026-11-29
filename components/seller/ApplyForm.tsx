"use client";

import { useActionState } from "react";
import { applySeller, type SellerFormState } from "@/app/actions/seller";
import { useI18n } from "@/components/providers/I18nProvider";

type Defaults = { storeName?: string; phone?: string; city?: string; focus?: string; description?: string | null };

export default function ApplyForm({ defaults = {} }: { defaults?: Defaults }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState<SellerFormState, FormData>(applySeller, {});

  if (state.ok) return <p className="rounded-[12px] bg-[#F1FAF5] border border-ok/30 p-4 text-ok font-medium">{t.sell.submitted}</p>;

  return (
    <form action={action} className="grid sm:grid-cols-2 gap-4">
      <div className="sm:col-span-2">
        <label className="label" htmlFor="storeName">{t.sell.storeName}</label>
        <input id="storeName" name="storeName" defaultValue={defaults.storeName} required maxLength={80} className="field h-11" />
      </div>
      <div>
        <label className="label" htmlFor="phone">{t.sell.storePhone}</label>
        <input id="phone" name="phone" type="tel" dir="ltr" defaultValue={defaults.phone} placeholder="01xxxxxxxxx" required className="field h-11 text-start" />
      </div>
      <div>
        <label className="label" htmlFor="city">{t.sell.storeCity}</label>
        <input id="city" name="city" defaultValue={defaults.city} required className="field h-11" />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="focus">{t.sell.storeFocus}</label>
        <select id="focus" name="focus" defaultValue={defaults.focus ?? "HARDWARE"} className="field h-11">
          {(["HARDWARE", "STUDY", "STYLE"] as const).map((g) => (
            <option key={g} value={g}>{t.sell.focusOptions[g]}</option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="description">{t.sell.storeDescription} <span className="text-ink-mute">({t.common.optional})</span></label>
        <textarea id="description" name="description" rows={3} maxLength={1500} defaultValue={defaults.description ?? ""} className="field" />
      </div>
      {state.error && <p className="sm:col-span-2 text-sm text-sale">{state.error}</p>}
      <div className="sm:col-span-2">
        <button className="btn-primary h-12 px-6 text-base" disabled={pending}>{pending ? t.common.loading : t.sell.submit}</button>
      </div>
    </form>
  );
}
