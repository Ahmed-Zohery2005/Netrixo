"use client";

import { useEffect } from "react";
import { useI18n } from "@/components/providers/I18nProvider";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="container py-20 text-center">
      <h1 className="font-display text-2xl font-semibold">{t.errors.errorTitle}</h1>
      <p className="mt-2 text-ink-soft">{t.errors.errorText}</p>
      <button onClick={reset} className="btn-primary mt-6">{t.errors.retry}</button>
    </div>
  );
}
