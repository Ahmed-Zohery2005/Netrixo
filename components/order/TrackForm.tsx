"use client";

import { useActionState } from "react";
import { trackOrder } from "@/app/actions/track";
import { useI18n } from "@/components/providers/I18nProvider";

export default function TrackForm() {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(trackOrder, {});
  return (
    <form action={action} className="mt-6 panel p-5 grid sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
      <div>
        <label className="label" htmlFor="tr-number">{t.track.number}</label>
        <input id="tr-number" name="number" required dir="ltr" placeholder="NX-261127-XXXXX" className="field h-11 text-start" />
      </div>
      <div>
        <label className="label" htmlFor="tr-phone">{t.track.phone}</label>
        <input id="tr-phone" name="phone" type="tel" required dir="ltr" placeholder="01xxxxxxxxx" className="field h-11 text-start" />
      </div>
      <button className="btn-primary h-11" disabled={pending}>{t.track.submit}</button>
      {state.error && <p className="sm:col-span-3 text-sm text-sale">{t.track.notFound}</p>}
    </form>
  );
}
