import Link from "next/link";
import { Suspense } from "react";
import { LuHeart } from "react-icons/lu";
import Logo from "@/components/Logo";
import { getCurrentUser } from "@/lib/auth";
import { categoryName } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { getCategories } from "@/lib/queries";
import { groupOpen } from "@/lib/sections";
import { getSettings } from "@/lib/settings";
import CartButton from "./CartButton";
import CategoryBar from "./CategoryBar";
import HeaderShell from "./HeaderShell";
import LocaleSwitcher from "./LocaleSwitcher";
import SearchBar from "./SearchBar";
import UserMenu from "./UserMenu";

export default async function Header() {
  const storeConfig = await getSettings();
  const [{ t, locale }, user, categories] = await Promise.all([getDictionary(), getCurrentUser(), getCategories()]);
  const unread = user ? await prisma.notification.count({ where: { userId: user.id, isRead: false } }) : 0;
  const nav = categories
    .filter((c) => !c.parentId && groupOpen(storeConfig, c.group))
    .map((c) => ({ slug: c.slug, name: categoryName(c, locale), group: c.group }));

  const trust = storeConfig.announcement ? [storeConfig.announcement] : t.x.home.trust.map((x) => fmt(x, { days: storeConfig.returnWindowDays }));
  return (
    <HeaderShell>
      <div className="bg-solder-deep text-white/85 text-[13px]">
        <div className="container flex items-center justify-between h-9 gap-4">
          <ul className="flex items-center gap-6 min-w-0 overflow-hidden">
            {trust.map((x, i) => (
              <li key={i} className={i === 0 ? "truncate" : "hidden lg:block whitespace-nowrap"}>{x}</li>
            ))}
          </ul>
          <div className="flex items-center gap-5 shrink-0">
            <Link href="/track" className="hidden sm:inline hover:text-white">{t.nav.trackOrder}</Link>
            {storeConfig.tradersEnabled && <Link href="/sell" className="hidden md:inline hover:text-white">{t.nav.sellOnNetrixo}</Link>}
            <LocaleSwitcher />
          </div>
        </div>
      </div>

      <div className="container flex items-center gap-4 lg:gap-10 h-[76px]">
        <Link href="/" aria-label="Netrixo" className="shrink-0">
          <Logo />
        </Link>
        <Suspense fallback={<div className="hidden md:block flex-1" />}>
          <SearchBar className="hidden md:block flex-1 max-w-2xl" />
        </Suspense>
        <div className="ms-auto flex items-center gap-1 sm:gap-3">
          <UserMenu user={user ? { name: user.name, role: user.role } : null} unread={unread} traders={storeConfig.tradersEnabled} />
          <Link href="/wishlist" className="hidden sm:flex flex-col items-center gap-0.5 text-ink hover:text-brand px-2">
            <LuHeart className="h-[22px] w-[22px]" strokeWidth={1.75} />
            <span className="text-[11px] text-ink-mute">{t.nav.wishlist}</span>
          </Link>
          <CartButton />
        </div>
      </div>
      {/* Fallbacks keep the same height, so the page below does not jump when these hydrate. */}
      <Suspense fallback={<div className="container md:hidden pb-3"><div className="h-12 rounded-[10px] bg-paper" /></div>}>
        <div className="container md:hidden pb-3">
          <SearchBar />
        </div>
      </Suspense>
      <Suspense fallback={<div className="h-[54px] bg-paper border-y border-line" />}>
        <CategoryBar categories={nav} services={storeConfig.servicesEnabled} traders={storeConfig.tradersEnabled} />
      </Suspense>
    </HeaderShell>
  );
}
