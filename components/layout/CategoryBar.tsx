"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { LuChevronDown, LuMenu, LuX } from "react-icons/lu";
import { useI18n } from "@/components/providers/I18nProvider";
import { cn } from "@/lib/utils";
import LocaleSwitcher from "./LocaleSwitcher";

export type NavCategory = { slug: string; name: string; group: "HARDWARE" | "STUDY" | "STYLE" };

const GROUPS = ["HARDWARE", "STUDY", "STYLE"] as const;

export default function CategoryBar({ categories, services = false, traders = true }: { categories: NavCategory[]; services?: boolean; traders?: boolean }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);

  useEffect(() => setDrawer(false), [pathname]);

  const byGroup = (g: (typeof GROUPS)[number]) => categories.filter((c) => c.group === g);
  // Categories arrive already filtered by the section switches; a group with nothing left is a closed section.
  const groups = GROUPS.filter((g) => byGroup(g).length > 0);
  const hasHardware = groups.includes("HARDWARE");
  const search = useSearchParams();
  const active = (g: (typeof GROUPS)[number]) =>
    pathname === "/shop" && (search.get("group") === g || byGroup(g).some((c) => c.slug === search.get("category")));

  return (
    <nav className="bg-paper border-y border-line" aria-label={t.nav.allCategories}>
      <div className="container flex items-center gap-1 h-[52px]">
        <button
          type="button"
          className="lg:hidden inline-flex items-center gap-2 h-9 px-3 rounded-lg bg-white border border-line text-sm font-medium"
          onClick={() => setDrawer(true)}
        >
          <LuMenu className="h-4 w-4" /> {t.nav.allCategories}
        </button>

        <ul className="hidden lg:flex items-stretch gap-6 h-full min-w-0 text-[14px]">
          {services && (
            <li className="flex">
              <Link
                href="/services"
                className={cn("inline-flex items-center whitespace-nowrap font-semibold text-copper border-b-[3px] pt-[3px]", pathname === "/services" ? "border-copper" : "border-transparent hover:border-copper/60")}
              >
                {t.x.services.nav}
              </Link>
            </li>
          )}
          {hasHardware && (<>
          <li className="relative group/menu flex">
            <Link
              href="/shop?group=HARDWARE"
              className={cn(
                "inline-flex items-center gap-1.5 whitespace-nowrap font-semibold text-brand border-b-[3px] pt-[3px]",
                active("HARDWARE") ? "border-copper" : "border-transparent hover:border-copper/60"
              )}
            >
              {t.nav.hardware}
              <LuChevronDown className="h-3.5 w-3.5 opacity-70" />
            </Link>
            <Menu items={byGroup("HARDWARE")} all={`/shop?group=HARDWARE`} label={t.common.seeAll} />
          </li>
          {byGroup("HARDWARE")
            .filter((c) => c.slug !== "kits")
            .slice(0, services ? 4 : 5)
            .map((c) => (
              <li key={c.slug} className="hidden xl:flex">
                <Link href={`/shop?category=${c.slug}`} className="inline-flex items-center whitespace-nowrap text-ink hover:text-brand">{c.name}</Link>
              </li>
            ))}
          </>)}
          {(hasHardware || services) && groups.some((g) => g !== "HARDWARE") && <li className="flex items-center" aria-hidden><span className="h-[18px] w-px bg-line" /></li>}
          {(["STUDY", "STYLE"] as const).filter((g) => groups.includes(g)).map((g) => (
            <li key={g} className="relative group/menu flex">
              <Link
                href={`/shop?group=${g}`}
                className={cn("inline-flex items-center gap-1 whitespace-nowrap text-ink border-b-[3px] pt-[3px] hover:text-brand", active(g) ? "border-copper" : "border-transparent")}
              >
                {t.groups[g]}
                <LuChevronDown className="h-3.5 w-3.5 opacity-60" />
              </Link>
              <Menu items={byGroup(g)} all={`/shop?group=${g}`} label={t.common.seeAll} />
            </li>
          ))}
        </ul>

        {hasHardware && <Link href="/shop?category=kits" className="ms-auto hidden md:inline-flex shrink-0 whitespace-nowrap items-center gap-2 h-9 px-3 rounded-lg text-sm font-medium bg-brand text-white hover:bg-brand-dark">
          <span className="h-2 w-2 rounded-full bg-copper-light" aria-hidden />
          {t.x.home.buildKit}
        </Link>}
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
            {services && (
              <div className="p-4 border-b border-line">
                <Link href="/services" className="font-display font-semibold text-copper">{t.x.services.nav}</Link>
              </div>
            )}
            {groups.map((g) => (
              <div key={g} className="p-4 border-b border-line">
                <Link href={`/shop?group=${g}`} className={`font-display font-semibold ${g === "HARDWARE" ? "text-brand" : ""}`}>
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
              {traders && <Link href="/sell" className="font-medium text-copper">{t.nav.sellOnNetrixo}</Link>}
              <Link href="/help" className="text-ink-soft">{t.nav.help}</Link>
              <LocaleSwitcher tone="dark" />
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}

function Menu({ items, all, label }: { items: NavCategory[]; all: string; label: string }) {
  return (
    <div className="invisible opacity-0 group-hover/menu:visible group-hover/menu:opacity-100 group-focus-within/menu:visible group-focus-within/menu:opacity-100 transition-opacity absolute start-0 top-full pt-1 z-40">
      <div className="panel shadow-xl shadow-ink/10 p-2 w-64">
        {items.map((c) => (
          <Link key={c.slug} href={`/shop?category=${c.slug}`} className="block px-3 py-2 rounded-lg text-[15px] hover:bg-paper">
            {c.name}
          </Link>
        ))}
        <Link href={all} className="block px-3 py-2 mt-1 rounded-lg text-sm text-brand hover:bg-brand-tint">{label}</Link>
      </div>
    </div>
  );
}
