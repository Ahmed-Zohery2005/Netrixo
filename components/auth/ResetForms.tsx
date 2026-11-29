"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset, resetPassword, type ResetState } from "@/app/actions/reset";
import { useI18n } from "@/components/providers/I18nProvider";

export function ForgotForm() {
  const { t } = useI18n();
  const r = t.x.reset;
  const [state, action, pending] = useActionState<ResetState, FormData>(requestPasswordReset, {});
  if (state.ok) return <p className="rounded-[12px] bg-brand-tint p-4 text-[15px]">{r.sent}</p>;
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="email" className="label">{t.auth.email}</label>
        <input id="email" name="email" type="email" dir="ltr" autoComplete="email" required className="field h-11 text-start" />
      </div>
      {state.error && <p className="text-sm text-sale">{state.error}</p>}
      <button className="btn-primary w-full h-11" disabled={pending}>{r.send}</button>
      <p className="text-sm text-center"><Link href="/login" className="link">{t.nav.login}</Link></p>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const { t } = useI18n();
  const r = t.x.reset;
  const [state, action, pending] = useActionState<ResetState, FormData>(resetPassword, {});
  if (state.ok) {
    return (
      <div className="space-y-4">
        <p className="rounded-[12px] bg-brand-tint p-4 text-[15px]">{r.done}</p>
        <Link href="/login" className="btn-primary w-full h-11">{t.nav.login}</Link>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <div>
        <label htmlFor="password" className="label">{r.password}</label>
        <input id="password" name="password" type="password" dir="ltr" autoComplete="new-password" required minLength={8} className="field h-11 text-start" />
        <p className="mt-1 text-xs text-ink-mute">{t.auth.passwordHint}</p>
      </div>
      <div>
        <label htmlFor="confirm" className="label">{r.confirm}</label>
        <input id="confirm" name="confirm" type="password" dir="ltr" autoComplete="new-password" required className="field h-11 text-start" />
      </div>
      {state.error && <p className="text-sm text-sale">{state.error}</p>}
      <button className="btn-primary w-full h-11" disabled={pending}>{r.save}</button>
    </form>
  );
}
