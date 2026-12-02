"use client";

import { useActionState } from "react";
import { subscribe } from "@/app/actions/newsletter";
import { useI18n } from "@/components/providers/I18nProvider";

export default function Newsletter() {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(subscribe, { status: "idle" as "idle" | "ok" | "invalid" });

  return (
    <section className="container mt-16">
      <div className="panel p-6 md:p-10 grid md:grid-cols-[1fr_auto] gap-6 items-center">
        <div>
          <h2 className="section-title">{t.home.newsletterTitle}</h2>
          <p className="mt-1.5 text-ink-soft">{t.home.newsletterText}</p>
        </div>
        <form action={action} className="flex flex-col sm:flex-row gap-2 w-full md:w-[440px]">
          <label htmlFor="nl-email" className="sr-only">{t.home.newsletterPlaceholder}</label>
          <input id="nl-email" name="email" type="email" autoComplete="email" required placeholder={t.home.newsletterPlaceholder} className="field h-11 flex-1" />
          <button className="btn-dark" disabled={pending}>{t.home.newsletterCta}</button>
          <p className="sr-only" aria-live="polite">{state.status}</p>
        </form>
        {state.status !== "idle" && (
          <p className={`md:col-span-2 text-sm ${state.status === "ok" ? "text-ok" : "text-sale"}`}>
            {state.status === "ok" ? t.home.newsletterDone : t.home.newsletterInvalid}
          </p>
        )}
      </div>
    </section>
  );
}
