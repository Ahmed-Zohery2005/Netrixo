"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import { LuMapPin, LuPlus } from "react-icons/lu";
import { deleteAddress, makeDefaultAddress, saveAddress, type AddressState } from "@/app/actions/addresses";
import { useI18n } from "@/components/providers/I18nProvider";
import { GOVERNORATES, governorateLabel } from "@/lib/governorates";

type Address = { id: string; label: string; fullName: string; phone: string; governorate: string; city: string; address: string; notes: string; isDefault: boolean };

function AddressForm({ value, onDone }: { value?: Address; onDone: () => void }) {
  const { t } = useI18n();
  const a = t.x.addresses;
  const [state, action, pending] = useActionState<AddressState, FormData>(saveAddress, {});
  const router = useRouter();
  useEffect(() => {
    if (state.ok) {
      router.refresh();
      onDone();
    }
  }, [state, router, onDone]);
  return (
    <form action={action} className="panel p-5 grid sm:grid-cols-2 gap-4">
      {value && <input type="hidden" name="id" value={value.id} />}
      <div>
        <label className="label" htmlFor="a-label">{a.label}</label>
        <input id="a-label" name="label" defaultValue={value?.label} placeholder={a.labelHint} maxLength={40} className="field h-11" />
      </div>
      <div>
        <label className="label" htmlFor="a-name">{t.checkout.fullName}</label>
        <input id="a-name" name="fullName" defaultValue={value?.fullName} required autoComplete="name" className="field h-11" />
      </div>
      <div>
        <label className="label" htmlFor="a-phone">{t.checkout.phone}</label>
        <input id="a-phone" name="phone" type="tel" autoComplete="tel" dir="ltr" defaultValue={value?.phone} required placeholder="01xxxxxxxxx" className="field h-11 text-start" />
      </div>
      <div>
        <label className="label" htmlFor="a-gov">{t.checkout.governorate}</label>
        <select id="a-gov" name="governorate" defaultValue={value?.governorate ?? ""} required className="field h-11">
          <option value="" disabled>{t.checkout.chooseGovernorate}</option>
          {GOVERNORATES.map((g, i) => <option key={g} value={g}>{t.governorates[i] ?? g}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="a-city">{t.checkout.city}</label>
        <input id="a-city" name="city" defaultValue={value?.city} required autoComplete="address-level2" className="field h-11" />
      </div>
      <div>
        <label className="label" htmlFor="a-notes">{t.checkout.notes}</label>
        <input id="a-notes" name="notes" defaultValue={value?.notes} className="field h-11" />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="a-address">{t.checkout.street}</label>
        <textarea id="a-address" name="address" rows={2} defaultValue={value?.address} required autoComplete="street-address" className="field" />
      </div>
      <label className="sm:col-span-2 flex items-center gap-2 text-sm">
        <input type="checkbox" name="isDefault" defaultChecked={value?.isDefault} className="h-4 w-4 accent-[#0D3A2C]" /> {a.makeDefault}
      </label>
      {state.error && <p className="sm:col-span-2 text-sm text-sale">{state.error}</p>}
      <div className="sm:col-span-2 flex gap-2">
        <button className="btn-primary" disabled={pending}>{pending ? t.common.saving : t.common.save}</button>
        <button type="button" className="btn-ghost" onClick={onDone}>{t.common.cancel}</button>
      </div>
    </form>
  );
}

export default function AddressBook({ addresses }: { addresses: Address[] }) {
  const { t } = useI18n();
  const a = t.x.addresses;
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (fn: () => Promise<unknown>) => start(async () => { await fn(); router.refresh(); });
  return (
    <div className="space-y-4">
      {editing === "new" ? (
        <AddressForm onDone={() => setEditing(null)} />
      ) : (
        addresses.length < 10 && (
          <button type="button" onClick={() => setEditing("new")} className="btn-primary"><LuPlus className="h-4 w-4" /> {a.add}</button>
        )
      )}
      {addresses.length === 0 && editing !== "new" && <p className="panel p-8 text-center text-ink-soft">{a.empty}</p>}
      <ul className="grid md:grid-cols-2 gap-4">
        {addresses.map((ad) =>
          editing === ad.id ? (
            <li key={ad.id} className="md:col-span-2"><AddressForm value={ad} onDone={() => setEditing(null)} /></li>
          ) : (
            <li key={ad.id} className="panel p-5">
              <p className="flex items-center gap-2 font-medium">
                <LuMapPin className="h-4 w-4 text-copper" /> {ad.label}
                {ad.isDefault && <span className="badge bg-brand-tint text-brand">{a.isDefault}</span>}
              </p>
              <p className="mt-2 text-[15px]">{ad.fullName} · <span dir="ltr">{ad.phone}</span></p>
              <p className="text-ink-soft text-[15px]">{ad.address}، {ad.city}، {governorateLabel(ad.governorate, t.governorates)}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="btn-ghost btn-sm" onClick={() => setEditing(ad.id)}>{a.edit}</button>
                {!ad.isDefault && <button type="button" disabled={pending} className="btn-ghost btn-sm" onClick={() => run(() => makeDefaultAddress(ad.id))}>{a.makeDefault}</button>}
                <button type="button" disabled={pending} className="btn-ghost btn-sm text-sale" onClick={() => { if (window.confirm(`${a.remove}?`)) run(() => deleteAddress(ad.id)); }}>{a.remove}</button>
              </div>
            </li>
          )
        )}
      </ul>
    </div>
  );
}
