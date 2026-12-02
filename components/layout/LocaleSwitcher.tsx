"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LuGlobe } from "react-icons/lu";
import { setLocale } from "@/app/actions/locale";
import { useI18n } from "@/components/providers/I18nProvider";
import { localeMeta, locales } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export default function LocaleSwitcher({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <label className={cn("relative inline-flex items-center gap-1.5", className)}>
      <LuGlobe className="h-4 w-4 opacity-80" aria-hidden />
      <span className="sr-only">{t.common.language}</span>
      <select
        value={locale}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value;
          start(async () => {
            await setLocale(next);
            router.refresh();
          });
        }}
        className={cn(
          "appearance-none bg-transparent border-0 p-0 pe-1 h-9 min-w-[64px] text-sm cursor-pointer focus:ring-0",
          tone === "light" ? "text-white" : "text-ink"
        )}
      >
        {locales.map((l) => (
          <option key={l} value={l} className="text-ink">
            {localeMeta[l].label}
          </option>
        ))}
      </select>
    </label>
  );
}
