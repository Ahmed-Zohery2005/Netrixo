"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import toast from "react-hot-toast";
import { respondToFee } from "@/app/actions/delivery";
import { useI18n } from "@/components/providers/I18nProvider";

export default function FeeApproval({ number, text }: { number: string; text: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const respond = (approve: boolean) =>
    start(async () => {
      const res = await respondToFee(number, approve);
      if (res.ok) toast.success(approve ? t.delivery.approved : t.delivery.declined);
      else toast.error(t.common.somethingWrong);
      router.refresh();
    });
  return (
    <div className="panel p-5 mb-6 border-copper/40 bg-copper-tint">
      <h2 className="font-display text-lg font-semibold">{t.delivery.feeTitle}</h2>
      <p className="mt-1 text-ink-soft">{text}</p>
      <div className="mt-4 flex gap-2">
        <button type="button" className="btn-primary" disabled={pending} onClick={() => respond(true)}>{t.delivery.approve}</button>
        <button type="button" className="btn-ghost" disabled={pending} onClick={() => respond(false)}>{t.delivery.decline}</button>
      </div>
    </div>
  );
}
