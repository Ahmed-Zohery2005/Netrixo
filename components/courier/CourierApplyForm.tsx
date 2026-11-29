"use client";

import { useActionState } from "react";
import { applyCourier, type CourierFormState } from "@/app/actions/delivery";
import { useI18n } from "@/components/providers/I18nProvider";
import { GOVERNORATES } from "@/lib/governorates";

type Defaults = { phone?: string; vehicle?: string; city?: string; governorates?: string[] };

export default function CourierApplyForm({ defaults = {} }: { defaults?: Defaults }) {
  const { t } = useI18n();
  const c = t.courier;
  const [state, action, pending] = useActionState<CourierFormState, FormData>(applyCourier, {});
  const chosen = new Set(defaults.governorates ?? []);
  return (
    <form action={action} className="grid sm:grid-cols-2 gap-4">
      <div>
        <label className="label" htmlFor="phone">{c.phone}</label>
        <input id="phone" name="phone" type="tel" dir="ltr" required defaultValue={defaults.phone} placeholder="01xxxxxxxxx" className="field h-11 text-start" />
      </div>
      <div>
        <label className="label" htmlFor="vehicle">{c.vehicle}</label>
        <select id="vehicle" name="vehicle" defaultValue={defaults.vehicle ?? "MOTORCYCLE"} className="field h-11">
          {(["MOTORCYCLE", "CAR", "BICYCLE", "VAN"] as const).map((v) => <option key={v} value={v}>{c.vehicles[v]}</option>)}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="city">{c.city}</label>
        <input id="city" name="city" required defaultValue={defaults.city} className="field h-11" />
      </div>
      <fieldset className="sm:col-span-2">
        <legend className="label">{c.areas}</legend>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 max-h-64 overflow-y-auto panel p-3">
          {GOVERNORATES.map((g, i) => (
            <label key={g} className="flex items-center gap-2 text-[15px]">
              <input type="checkbox" name="governorates" value={g} defaultChecked={chosen.has(g)} className="rounded border-line text-brand focus:ring-brand" />
              {t.governorates[i]}
            </label>
          ))}
        </div>
      </fieldset>
      {state.error && <p className="sm:col-span-2 text-sm text-sale">{state.error}</p>}
      <div className="sm:col-span-2">
        <button className="btn-primary h-12 px-6 text-base" disabled={pending}>{pending ? t.common.loading : c.submit}</button>
      </div>
    </form>
  );
}
