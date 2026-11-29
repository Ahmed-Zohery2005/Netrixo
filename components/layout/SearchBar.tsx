"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { LuSearch } from "react-icons/lu";
import { useI18n } from "@/components/providers/I18nProvider";
import { cn } from "@/lib/utils";

export default function SearchBar({ className }: { className?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const id = useId();

  return (
    <form
      role="search"
      className={cn("relative", className)}
      onSubmit={(e) => {
        e.preventDefault();
        const value = q.trim();
        router.push(value ? `/shop?q=${encodeURIComponent(value)}` : "/shop");
      }}
    >
      <label htmlFor={id} className="sr-only">
        {t.common.search}
      </label>
      <input
        id={id}
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t.common.searchPlaceholder}
        className="field h-12 pe-14 ps-4 bg-paper border-line focus:bg-white"
        autoComplete="off"
      />
      <button
        type="submit"
        aria-label={t.common.search}
        className="absolute top-1 end-1 h-10 w-11 rounded-lg bg-brand text-white grid place-items-center hover:bg-brand-dark transition-colors"
      >
        <LuSearch className="h-5 w-5" />
      </button>
    </form>
  );
}
