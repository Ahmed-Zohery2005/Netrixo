import Link from "next/link";
import { Suspense } from "react";
import { LuHeart, LuPhone, LuTruck } from "react-icons/lu";
import Logo from "@/components/Logo";
import { getCurrentUser } from "@/lib/auth";
import { categoryName } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { formatPrice } from "@/lib/money";
import { getCategories } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import CartButton from "./CartButton";
import CategoryBar from "./CategoryBar";
import LocaleSwitcher from "./LocaleSwitcher";
import SearchBar from "./SearchBar";
import UserMenu from "./UserMenu";

export default async function Header() {
  const storeConfig = await getSettings();
  const [{ t, locale }, user, categories] = await Promise.all([getDictionary(), getCurrentUser(), getCategories()]);
  const unread = user ? await prisma.notification.count({ where: { userId: user.id, isRead: false } }) : 0;
  const nav = categories
    .filter((c) => !c.parentId)
    .map((c) => ({ slug: c.slug, name: categoryName(c, locale), group: c.group }));

  return (
    <header className="bg-white sticky top-0 z-30 shadow-[0_1px_0_#E3E7EE]">
      <div className="bg-solder-deep text-white/85 text-[13px]">
        <div className="container flex items-center justify-between h-9 gap-4">
          <p className="flex items-center gap-2 truncate">
            <LuTruck className="h-4 w-4 text-copper-light shrink-0" />
            <span className="truncate">{fmt(t.nav.topbar, { amount: formatPrice(storeConfig.freeShippingThreshold, locale) })}</span>
          </p>
          <div className="flex items-center gap-5 shrink-0">
            <a href={`tel:${storeConfig.supportPhone.replace(/\s/g, "")}`} className="hidden md:inline-flex items-center gap-1.5 hover:text-white" dir="ltr">
              <LuPhone className="h-3.5 w-3.5" /> {storeConfig.supportPhone}
            </a>
            <Link href="/help" className="hidden sm:inline hover:text-white">
              {t.nav.help}
            </Link>
            <LocaleSwitcher />
          </div>
        </div>
      </div>

      <div className="container flex items-center gap-4 lg:gap-8 h-[72px]">
        <Link href="/" aria-label="Netrixo" className="shrink-0">
          <Logo />
        </Link>
        <Suspense fallback={<div className="hidden md:block flex-1" />}>
          <SearchBar className="hidden md:block flex-1 max-w-2xl" />
        </Suspense>
        <div className="ms-auto flex items-center gap-1 sm:gap-2">
          <UserMenu user={user ? { name: user.name, role: user.role } : null} unread={unread} />
          <Link href="/wishlist" className="hidden sm:flex flex-col items-center gap-0.5 text-ink hover:text-brand px-2">
            <LuHeart className="h-6 w-6" />
            <span className="text-[11px] font-medium">{t.nav.wishlist}</span>
          </Link>
          <CartButton />
        </div>
      </div>
      <Suspense fallback={null}>
        <div className="container md:hidden pb-3">
          <SearchBar />
        </div>
      </Suspense>
      <CategoryBar categories={nav} />
    </header>
  );
}
