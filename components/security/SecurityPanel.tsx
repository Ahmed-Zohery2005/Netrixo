"use client";

import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import toast from "react-hot-toast";
import { LuCopy, LuShieldCheck } from "react-icons/lu";
import { confirmTotp, disableTotp, regenerateRecoveryCodes, signOutEverywhere, startTotpSetup } from "@/app/actions/security";
import { useI18n } from "@/components/providers/I18nProvider";

export default function SecurityPanel({ enabled, isOwner }: { enabled: boolean; isOwner: boolean }) {
  const { t } = useI18n();
  const s = t.security;
  const router = useRouter();
  const [pending, start] = useTransition();
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"none" | "disable" | "regen">("none");

  if (codes) {
    return (
      <section className="panel p-5">
        <h2 className="font-display text-lg font-medium">{s.recoveryTitle}</h2>
        <p className="text-sm text-ink-soft mt-1">{s.recoveryText}</p>
        <ul className="mt-4 grid grid-cols-2 gap-2 font-mono text-[15px]" dir="ltr">
          {codes.map((c) => <li key={c} className="rounded-lg bg-paper border border-line px-3 py-2 text-center">{c}</li>)}
        </ul>
        <div className="mt-4 flex gap-2">
          <button type="button" className="btn-ghost btn-sm" onClick={() => navigator.clipboard?.writeText(codes.join("\n"))}>
            <LuCopy className="h-4 w-4" />
          </button>
          <button type="button" className="btn-primary btn-sm" onClick={() => { setCodes(null); router.refresh(); }}>{s.saved}</button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <section className="panel p-5">
        <div className="flex items-start gap-3">
          <LuShieldCheck className={`h-6 w-6 shrink-0 ${enabled ? "text-ok" : "text-ink-mute"}`} />
          <div className="flex-1">
            <h2 className="font-display text-lg font-medium">{s.twoFactor}</h2>
            <p className="text-sm text-ink-soft mt-1">{s.twoFactorText}</p>
            {enabled && <p className="mt-2 text-ok font-medium">{s.enabled}</p>}
          </div>
        </div>

        {!enabled && !setup && (
          <button
            type="button"
            className="btn-primary mt-4"
            disabled={pending}
            onClick={() => start(async () => {
              const res = await startTotpSetup();
              if (res.ok) setSetup({ secret: res.secret, qr: res.qr });
              else toast.error(t.common.somethingWrong);
            })}
          >
            {s.setup}
          </button>
        )}

        {!enabled && setup && (
          <div className="mt-4 grid sm:grid-cols-[220px_1fr] gap-5 items-start">
            <img src={setup.qr} alt="" className="rounded-lg border border-line bg-white w-[220px] h-[220px]" />
            <div className="space-y-3">
              <p className="text-sm text-ink-soft">{s.scan}</p>
              <p className="text-sm"><span className="text-ink-mute">{s.key}: </span><code className="break-all font-mono" dir="ltr">{setup.secret}</code></p>
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  start(async () => {
                    const res = await confirmTotp(code);
                    if (res.ok) { setCodes(res.codes); setSetup(null); setCode(""); }
                    else toast.error(s.wrongCode);
                  });
                }}
              >
                <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="123456" aria-label={s.enterCode} className="field h-11 w-36 text-center tracking-widest" dir="ltr" />
                <button className="btn-primary" disabled={pending || code.length !== 6}>{s.verify}</button>
              </form>
            </div>
          </div>
        )}

        {enabled && (
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn-ghost btn-sm" onClick={() => setMode(mode === "regen" ? "none" : "regen")}>{s.regenerate}</button>
            {!isOwner && <button type="button" className="btn-ghost btn-sm text-sale" onClick={() => setMode(mode === "disable" ? "none" : "disable")}>{s.disable}</button>}
          </div>
        )}
        {enabled && isOwner && <p className="mt-2 text-xs text-ink-mute">{s.ownerKeep}</p>}

        {mode !== "none" && (
          <form
            className="mt-4 flex flex-wrap gap-2 items-end"
            onSubmit={(e) => {
              e.preventDefault();
              start(async () => {
                if (mode === "regen") {
                  const res = await regenerateRecoveryCodes(code);
                  if (res.ok) { setCodes(res.codes); setMode("none"); setCode(""); }
                  else toast.error(s.wrongCode);
                } else {
                  const res = await disableTotp(password, code);
                  if (res.ok) { toast.success(s.disabled); signOut({ callbackUrl: "/login" }); }
                  else toast.error(s.wrongCode);
                }
              });
            }}
          >
            <p className="w-full text-sm text-ink-soft">{mode === "regen" ? s.regenerateText : s.disableText}</p>
            {mode === "disable" && (
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t.auth.password} className="field h-10 w-52" dir="ltr" autoComplete="current-password" />
            )}
            <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={6} placeholder="123456" aria-label={s.enterCode} className="field h-10 w-32 text-center tracking-widest" dir="ltr" />
            <button className="btn-dark btn-sm h-10" disabled={pending}>{t.common.save}</button>
          </form>
        )}
      </section>

      <section className="panel p-5">
        <h2 className="font-display text-lg font-medium">{s.signOutAll}</h2>
        <p className="text-sm text-ink-soft mt-1">{s.signOutAllText}</p>
        <button
          type="button"
          className="btn-ghost btn-sm mt-3 text-sale"
          disabled={pending}
          onClick={() => start(async () => {
            const res = await signOutEverywhere();
            if (res.ok) signOut({ callbackUrl: "/login" });
          })}
        >
          {s.signOutAll}
        </button>
      </section>
    </div>
  );
}
