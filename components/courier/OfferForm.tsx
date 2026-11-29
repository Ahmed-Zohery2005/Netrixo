"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import toast from "react-hot-toast";
import { submitOffer, type CourierFormState } from "@/app/actions/delivery";
import { useI18n } from "@/components/providers/I18nProvider";

export default function OfferForm({ orderId, current }: { orderId: string; current?: number }) {
  const { t } = useI18n();
  const router = useRouter();
  const [state, action, pending] = useActionState<CourierFormState, FormData>(submitOffer, {});
  useEffect(() => {
    if (state.ok) {
      toast.success(t.courier.offerSent);
      router.refresh();
    } else if (state.error) toast.error(state.error);
  }, [state, router, t]);
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="orderId" value={orderId} />
      <label className="text-xs text-ink-mute">
        {t.courier.yourPrice}
        <input name="price" type="number" min={1} required defaultValue={current} className="field h-10 w-32 mt-1" dir="ltr" />
      </label>
      <label className="text-xs text-ink-mute flex-1 min-w-[160px]">
        {t.courier.note}
        <input name="note" maxLength={300} className="field h-10 mt-1" />
      </label>
      <button className="btn-primary btn-sm h-10" disabled={pending}>{current ? t.courier.updateOffer : t.courier.sendOffer}</button>
    </form>
  );
}
