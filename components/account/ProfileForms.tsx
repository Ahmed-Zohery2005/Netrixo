"use client";

import { signOut } from "next-auth/react";
import { useActionState, useEffect } from "react";
import { changePassword, updateProfile, type FormState } from "@/app/actions/account";
import { useI18n } from "@/components/providers/I18nProvider";

export default function ProfileForms({ name, email, phone }: { name: string; email: string; phone: string }) {
  const { t } = useI18n();
  const [p, profileAction, p1] = useActionState<FormState, FormData>(updateProfile, {});
  const [w, passwordAction, p2] = useActionState<FormState, FormData>(changePassword, {});
  useEffect(() => {
    if (w.signedOut) {
      const id = setTimeout(() => signOut({ callbackUrl: "/login" }), 1500);
      return () => clearTimeout(id);
    }
  }, [w.signedOut]);

  return (
    <div className="space-y-5">
      <form action={profileAction} className="panel p-5 space-y-4">
        <h2 className="font-display text-lg font-medium">{t.account.profile}</h2>
        <div>
          <label className="label" htmlFor="pf-name">{t.auth.name}</label>
          <input id="pf-name" name="name" defaultValue={name} autoComplete="name" className="field h-11" required />
        </div>
        <div>
          <label className="label" htmlFor="pf-email">{t.auth.email}</label>
          <input id="pf-email" value={email} disabled dir="ltr" className="field h-11 bg-paper text-start" />
        </div>
        <div>
          <label className="label" htmlFor="pf-phone">{t.auth.phone}</label>
          <input id="pf-phone" name="phone" type="tel" defaultValue={phone} dir="ltr" inputMode="tel" autoComplete="tel" className="field h-11 text-start" />
        </div>
        {p.error && <p className="text-sm text-sale">{p.error}</p>}
        {p.ok && <p className="text-sm text-ok">{t.account.profileSaved}</p>}
        <button className="btn-dark" disabled={p1}>{p1 ? t.common.saving : t.common.save}</button>
      </form>
      <form action={passwordAction} className="panel p-5 space-y-4">
        <h2 className="font-display text-lg font-medium">{t.account.changePassword}</h2>
        <div>
          <label className="label" htmlFor="pw-current">{t.account.currentPassword}</label>
          <input id="pw-current" name="current" type="password" dir="ltr" autoComplete="current-password" className="field h-11 text-start" required />
        </div>
        <div>
          <label className="label" htmlFor="pw-next">{t.account.newPassword}</label>
          <input id="pw-next" name="next" type="password" dir="ltr" autoComplete="new-password" minLength={8} className="field h-11 text-start" required />
        </div>
        {w.error && <p className="text-sm text-sale">{w.error}</p>}
        {w.ok && <p className="text-sm text-ok">{t.security.passwordChangedSignIn}</p>}
        <button className="btn-ghost" disabled={p2}>{t.account.changePassword}</button>
      </form>
    </div>
  );
}
