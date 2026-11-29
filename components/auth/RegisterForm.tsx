"use client";

import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useActionState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { registerUser, type RegisterState } from "@/app/actions/auth";
import { useI18n } from "@/components/providers/I18nProvider";

export default function RegisterForm() {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const raw = params.get("callbackUrl");
  const callbackUrl = raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
  const password = useRef("");
  const [state, action, pending] = useActionState<RegisterState, FormData>(registerUser, {});

  useEffect(() => {
    if (state.ok && state.email) {
      signIn("credentials", { email: state.email, password: password.current, redirect: false }).then(() => {
        toast.success(t.auth.created);
        router.replace(callbackUrl);
        router.refresh();
      });
    }
  }, [state, router, callbackUrl, t]);

  return (
    <form action={(fd) => { password.current = String(fd.get("password") ?? ""); return action(fd); }} className="space-y-4">
      <div>
        <label htmlFor="name" className="label">{t.auth.name}</label>
        <input id="name" name="name" autoComplete="name" required className="field h-11" />
      </div>
      <div>
        <label htmlFor="email" className="label">{t.auth.email}</label>
        <input id="email" name="email" type="email" dir="ltr" autoComplete="email" required className="field h-11 text-start" />
      </div>
      <div>
        <label htmlFor="password" className="label">{t.auth.password}</label>
        <input id="password" name="password" type="password" dir="ltr" autoComplete="new-password" minLength={8} required className="field h-11 text-start" />
        <p className="mt-1 text-xs text-ink-mute">{t.auth.passwordHint}</p>
      </div>
      {state.error && <p className="text-sm text-sale" role="alert">{state.error}</p>}
      <button className="btn-primary w-full h-12 text-base" disabled={pending || state.ok}>{pending ? t.common.loading : t.auth.registerCta}</button>
      <p className="text-center text-sm text-ink-soft">
        {t.auth.haveAccount} <Link href="/login" className="link">{t.nav.login}</Link>
      </p>
    </form>
  );
}
