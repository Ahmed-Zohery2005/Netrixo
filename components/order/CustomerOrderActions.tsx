"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { LuRotateCcw, LuX } from "react-icons/lu";
import { cancelOrder, submitPaymentRef } from "@/app/actions/orders";
import { requestReturn, type ReturnFormState } from "@/app/actions/returns";
import { useI18n } from "@/components/providers/I18nProvider";

export function PaymentRefForm({ number, instruction, current }: { number: string; instruction: string; current: string | null }) {
  const { t } = useI18n();
  const p = t.x.payment;
  const [ref, setRef] = useState(current ?? "");
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <div className="panel p-5 mb-6 border-copper/40 bg-copper-tint/50">
      <p className="font-medium">{instruction}</p>
      <form
        className="mt-3 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const res = await submitPaymentRef(number, ref);
            if (res.ok) { setDone(true); router.refresh(); }
          });
        }}
      >
        <label className="sr-only" htmlFor="pay-ref">{p.ref}</label>
        <input id="pay-ref" value={ref} onChange={(e) => setRef(e.target.value)} placeholder={p.refHint} dir="ltr" className="field h-11 flex-1 min-w-[220px] mono" minLength={4} maxLength={80} required />
        <button className="btn-primary h-11" disabled={pending || ref.trim().length < 4}>{p.submit}</button>
      </form>
      {done && <p className="mt-2 text-sm text-ok">{p.submitted}</p>}
    </div>
  );
}

export function CancelOrderButton({ number }: { number: string }) {
  const { t } = useI18n();
  const o = t.x.orderx;
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-ghost btn-sm text-sale">
        <LuX className="h-4 w-4" /> {o.cancel}
      </button>
    );
  }
  return (
    <div className="panel p-4 space-y-3">
      <p className="text-sm">{o.cancelConfirm}</p>
      <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={o.cancelReason} className="field h-10" maxLength={300} />
      {error && <p className="text-sm text-sale">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          className="btn btn-sm bg-sale text-white hover:bg-sale/90"
          onClick={() =>
            start(async () => {
              const res = await cancelOrder(number, reason);
              if (res.ok) router.refresh();
              else setError(res.error ?? t.common.somethingWrong);
            })
          }
        >
          {o.cancel}
        </button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setOpen(false)}>{t.common.cancel}</button>
      </div>
    </div>
  );
}

export function ReturnRequestForm({ number, itemId, max }: { number: string; itemId: string; max: number }) {
  const { t } = useI18n();
  const r = t.x.returns;
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<ReturnFormState, FormData>(requestReturn, {});
  if (state.ok) return <p className="text-sm text-ok mt-2">{r.submitted}</p>;
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-2 inline-flex items-center gap-1.5 text-sm text-brand hover:underline">
        <LuRotateCcw className="h-4 w-4" /> {r.request}
      </button>
    );
  }
  return (
    <form action={action} className="mt-3 grid sm:grid-cols-[1fr_90px] gap-2 rounded-[12px] border border-line p-3">
      <input type="hidden" name="number" value={number} />
      <input type="hidden" name="itemId" value={itemId} />
      <select name="reason" className="field h-10" aria-label={r.reason} defaultValue="DAMAGED">
        {(Object.keys(r.reasons) as (keyof typeof r.reasons)[]).map((k) => (
          <option key={k} value={k}>{r.reasons[k]}</option>
        ))}
      </select>
      <input name="quantity" type="number" min={1} max={max} defaultValue={1} aria-label={r.quantity} className="field h-10" />
      <textarea name="details" rows={2} placeholder={r.details} className="field sm:col-span-2" maxLength={1000} />
      {state.error && <p className="text-sm text-sale sm:col-span-2">{state.error}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <button className="btn-primary btn-sm" disabled={pending}>{r.submit}</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setOpen(false)}>{t.common.cancel}</button>
      </div>
    </form>
  );
}
