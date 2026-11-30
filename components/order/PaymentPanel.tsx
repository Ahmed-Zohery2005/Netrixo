"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LuCheck, LuCopy, LuPaperclip, LuTimer } from "react-icons/lu";
import { submitPaymentRef } from "@/app/actions/orders";
import { useI18n } from "@/components/providers/I18nProvider";
import { fmt } from "@/lib/i18n/format";

function CopyField({ label, value, copy, copied, ltr = false }: { label: string; value: string; copy: string; copied: string; ltr?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <div className="rounded-[10px] border border-copper/35 bg-white/70 px-3 py-2.5">
      <p className="text-xs text-ink-mute">{label}</p>
      <div className="mt-1 flex items-center gap-2">
        <span dir={ltr ? "ltr" : undefined} className={`${ltr ? "mono " : ""}text-[15px] font-medium truncate flex-1`}>{value}</span>
        <button
          type="button"
          className="btn-ghost btn-sm shrink-0 gap-1"
          onClick={() => {
            navigator.clipboard?.writeText(value).then(() => {
              setDone(true);
              setTimeout(() => setDone(false), 1800);
            }).catch(() => {});
          }}
        >
          {done ? <LuCheck className="h-3.5 w-3.5 text-ok" /> : <LuCopy className="h-3.5 w-3.5" />}
          {done ? copied : copy}
        </button>
      </div>
    </div>
  );
}

/** Live countdown so the customer can see the window closing, not just read about it. */
function Countdown({ dueAt, template }: { dueAt: string; template: string }) {
  const [left, setLeft] = useState(() => new Date(dueAt).getTime() - Date.now());
  useEffect(() => {
    const id = setInterval(() => setLeft(new Date(dueAt).getTime() - Date.now()), 30_000);
    return () => clearInterval(id);
  }, [dueAt]);
  if (left <= 0) return null;
  const hours = Math.floor(left / 3_600_000);
  const mins = Math.floor((left % 3_600_000) / 60_000);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-copper/15 text-copper-dark px-3 py-1 text-[13px] font-medium">
      <LuTimer className="h-3.5 w-3.5" />
      {fmt(template, { hours, mins })}
    </span>
  );
}

export default function PaymentPanel({
  number, method, target, amount, current, dueAt, hasProof,
}: {
  number: string;
  method: "INSTAPAY" | "WALLET";
  target: string;
  amount: string;
  current: string | null;
  dueAt: string | null;
  hasProof: boolean;
}) {
  const { t } = useI18n();
  const p = t.x.payment;
  const o = t.x.orderx;
  const [ref, setRef] = useState(current ?? "");
  const [proof, setProof] = useState<string | null>(hasProof ? "kept" : null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function pickFile(file: File) {
    setUploading(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("number", number);
      const res = await fetch("/api/upload/receipt", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) setProof(data.url);
      else setError(t.common.somethingWrong);
    } catch {
      setError(t.common.somethingWrong);
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="panel p-5 mb-6 border-copper/40 bg-copper-tint/50">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-medium">{method === "INSTAPAY" ? p.instapayTitle : p.walletTitle}</h2>
        {dueAt && <Countdown dueAt={dueAt} template={o.payWindowLeft} />}
      </div>

      <div className="mt-4 grid sm:grid-cols-2 gap-3">
        <CopyField label={o.amount} value={amount} copy={o.copy} copied={o.copied} />
        <CopyField label={o.sendTo} value={target} copy={o.copy} copied={o.copied} ltr />
      </div>

      <form
        className="mt-4 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          start(async () => {
            const res = await submitPaymentRef(number, ref, proof && proof !== "kept" ? proof : undefined);
            if (res.ok) { setDone(true); router.refresh(); }
            else setError(res.error ?? t.common.somethingWrong);
          });
        }}
      >
        <div>
          <label className="label" htmlFor="pay-ref">{p.ref}</label>
          <input
            id="pay-ref" value={ref} onChange={(e) => setRef(e.target.value)}
            placeholder={p.refHint} dir="ltr"
            className="field h-11" minLength={4} maxLength={80} required
          />
        </div>

        <div>
          <input
            ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp"
            className="sr-only" id="pay-proof"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void pickFile(f); }}
          />
          <button type="button" className="btn-ghost btn-sm gap-1.5" onClick={() => fileRef.current?.click()} disabled={uploading}>
            {proof ? <LuCheck className="h-4 w-4 text-ok" /> : <LuPaperclip className="h-4 w-4" />}
            {proof ? o.proofAdded : o.uploadProof}
          </button>
        </div>

        {error && <p className="text-sm text-sale">{error}</p>}
        <button className="btn-primary h-11" disabled={pending || uploading || ref.trim().length < 4}>{p.submit}</button>
        {done && <p className="text-sm text-ok">{p.submitted}</p>}
      </form>
    </section>
  );
}
