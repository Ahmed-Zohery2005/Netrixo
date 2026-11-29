"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LuChevronDown, LuMenu, LuX } from "react-icons/lu";
import { useI18n } from "@/components/providers/I18nProvider";
import LocaleSwitcher from "./LocaleSwitcher";

export type NavCategory = { slug: string; name: string; group: "HARDWARE" | "STUDY" | "STYLE" };

const GROUPS = ["HARDWARE", "STUDY", "STYLE"] as const;

export default function CategoryBar({ categories }: { categories: NavCategory[] }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);

  useEffect(() => setDrawer(false), [pathname]);

  const byGroup = (g: (typeof GROUPS)[number]) => categories.filter((c) => c.group === g);

  return (
    <nav className="border-t border-line bg-white" aria-label={t.nav.allCategories}>
      <div className="container flex items-center gap-1 h-12">
        <button
          type="button"
          className="lg:hidden inline-flex items-center gap-2 h-9 px-3 rounded-lg bg-paper text-sm font-medium"
          onClick={() => setDrawer(true)}
        >
          <LuMenu className="h-4 w-4" /> {t.nav.allCategories}
        </button>

        <ul className="hidden lg:flex items-center gap-1 min-w-0">
          {GROUPS.map((g) => (
            <li key={g} className="relative group/menu">
              <Link
                href={`/shop?group=${g}`}
                className={
                  g === "HARDWARE"
                    ? "inline-flex items-center gap-2 h-9 px-3.5 rounded-lg whitespace-nowrap bg-solder text-white font-display text-[15px] font-medium hover:bg-solder-mid"
                    : "inline-flex items-center gap-1.5 h-9 px-3 rounded-lg whitespace-nowrap font-display text-[15px] text-ink hover:bg-paper"
                }
              >
                {g === "HARDWARE" && <span className="h-2 w-2 rounded-full bg-copper-light animate-led" aria-hidden />}
                {g === "HARDWARE" ? t.nav.hardware : t.groups[g]}
                <LuChevronDown className="h-3.5 w-3.5 opacity-70 transition-transform group-hover/menu:rotate-180" />
              </Link>
              <div className="invisible opacity-0 group-hover/menu:visible group-hover/menu:opacity-100 group-focus-within/menu:visible group-focus-within/menu:opacity-100 transition-opacity absolute start-0 top-full pt-2 z-40">
                <div className="panel shadow-xl shadow-ink/10 p-2 w-64">
                  {byGroup(g).map((c) => (
                    <Link key={c.slug} href={`/shop?category=${c.slug}`} className="block px-3 py-2 rounded-lg text-[15px] hover:bg-paper">
                      {c.name}
                    </Link>
                  ))}
                  <Link href={`/shop?group=${g}`} className="block px-3 py-2 mt-1 rounded-lg text-sm text-brand hover:bg-brand-tint">
                    {t.common.seeAll}
                  </Link>
                </div>
              </div>
            </li>
          ))}
          <li className="hidden xl:flex ms-2 ps-3 border-s border-line items-center gap-1 min-w-0 overflow-hidden">
            {byGroup("HARDWARE")
              .slice(0, 4)
              .map((c) => (
                <Link key={c.slug} href={`/shop?category=${c.slug}`} className="h-9 px-2.5 inline-flex items-center rounded-lg whitespace-nowrap text-sm text-ink-soft hover:text-ink hover:bg-paper">
                  {c.name}
                </Link>
              ))}
          </li>
        </ul>

        <Link href="/sell" className="ms-auto hidden md:inline-flex shrink-0 whitespace-nowrap items-center h-9 px-3 text-sm font-medium text-copper hover:text-ink">
          {t.nav.sellOnNetrixo}
        </Link>
      </div>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 start-0 w-[86%] max-w-sm bg-white overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-line">
              <span className="font-display font-semibold">{t.nav.allCategories}</span>
              <button type="button" onClick={() => setDrawer(false)} aria-label={t.common.close} className="h-9 w-9 grid place-items-center rounded-lg hover:bg-paper">
                <LuX className="h-5 w-5" />
              </button>
            </div>
            {GROUPS.map((g) => (
              <div key={g} className="p-4 border-b border-line">
                <Link href={`/shop?group=${g}`} className={`font-display font-semibold ${g === "HARDWARE" ? "text-solder" : ""}`}>
                  {g === "HARDWARE" ? t.nav.hardware : t.groups[g]}
                </Link>
                <ul className="mt-2 grid grid-cols-2 gap-1">
                  {byGroup(g).map((c) => (
                    <li key={c.slug}>
                      <Link href={`/shop?category=${c.slug}`} className="block py-1.5 text-[15px] text-ink-soft">
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div className="p-4 flex flex-col gap-3">
              <Link href="/sell" className="font-medium text-copper">{t.nav.sellOnNetrixo}</Link>
              <Link href="/help" className="text-ink-soft">{t.nav.help}</Link>
              <LocaleSwitcher tone="dark" />
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
