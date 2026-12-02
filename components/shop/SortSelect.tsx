"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useI18n } from "@/components/providers/I18nProvider";

export const SORTS = ["featured", "newest", "priceAsc", "priceDesc", "popular", "rating"] as const;

export default function SortSelect() {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const value = params.get("sort") ?? "featured";

  return (
    <label className="flex items-center gap-2 text-sm text-ink-soft">
      <span className="hidden sm:inline">{t.shop.sort}</span>
      <select
        className="field h-11 lg:h-10 w-auto py-0 text-sm"
        value={value}
        onChange={(e) => {
          const next = new URLSearchParams(params.toString());
          next.set("sort", e.target.value);
          next.delete("page");
          router.push(`${pathname}?${next.toString()}`);
        }}
      >
        {SORTS.map((s) => (
          <option key={s} value={s}>
            {t.shop.sortOptions[s]}
          </option>
        ))}
      </select>
    </label>
  );
}
