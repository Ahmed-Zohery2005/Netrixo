"use client";

import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { useI18n } from "@/components/providers/I18nProvider";

function safeCallback(raw: string | null) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return "/";
  return raw;
}

export default function LoginForm() {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = safeCallback(params.get("callbackUrl"));
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [needCode, setNeedCode] = useState(false);
  const creds = useRef({ email: "", password: "" });

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        setPending(true);
        const fd = new FormData(e.currentTarget);
        if (!needCode) creds.current = { email: String(fd.get("email") ?? ""), password: String(fd.get("password") ?? "") };
        const res = await signIn("credentials", {
          ...creds.current,
          code: needCode ? String(fd.get("code") ?? "") : "",
          redirect: false,
        });
        setPending(false);
        if (!res || res.error) {
          const err = res?.error ?? "";
          if (err === "2FA_REQUIRED") return setNeedCode(true);
          if (err === "2FA_INVALID") return setError(t.auth.codeInvalid);
          if (err === "LOCKED") return setError(t.auth.locked);
          return setError(t.auth.invalid);
        }
        toast.success(t.auth.welcome);
        router.replace(callbackUrl);
        router.refresh();
      }}
    >
      {!needCode ? (
        <>
          <div>
            <label htmlFor="email" className="label">{t.auth.email}</label>
            <input id="email" name="email" type="email" dir="ltr" autoComplete="username" required className="field h-11 text-start" />
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="password" className="label">{t.auth.password}</label>
              <Link href="/forgot-password" className="inline-block py-2 -my-2 text-sm link">{t.x.reset.forgot}</Link>
            </div>
            <input id="password" name="password" type="password" dir="ltr" autoComplete="current-password" required className="field h-11 text-start" />
          </div>
        </>
      ) : (
        <div>
          <label htmlFor="code" className="label">{t.auth.code}</label>
          <input id="code" name="code" dir="ltr" inputMode="text" autoComplete="one-time-code" autoFocus required maxLength={11} placeholder="123456" className="field h-12 text-center text-lg tracking-[0.3em]" />
          <p className="mt-1 text-xs text-ink-mute">{t.auth.codeHint}</p>
        </div>
      )}
      {error && <p className="text-sm text-sale" role="alert">{error}</p>}
      <button className="btn-primary w-full h-12 text-base" disabled={pending}>{pending ? t.common.loading : t.auth.loginCta}</button>
      {!needCode && (
        <p className="text-center text-sm text-ink-soft">
          {t.auth.noAccount}{" "}
          <Link href={`/register${callbackUrl !== "/" ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : ""}`} className="link">{t.nav.register}</Link>
        </p>
      )}
    </form>
  );
}
