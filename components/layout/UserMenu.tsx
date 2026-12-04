"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { LuBike, LuShieldCheck, LuBell, LuChevronDown, LuHeart, LuLayoutDashboard, LuLogOut, LuPackage, LuStore, LuUser } from "react-icons/lu";
import { useI18n } from "@/components/providers/I18nProvider";

type MenuUser = { name?: string | null; role: "CUSTOMER" | "SELLER" | "COURIER" | "STAFF" | "OWNER" } | null;

export default function UserMenu({ user, unread, traders = true }: { user: MenuUser; unread: number; traders?: boolean }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  if (!user) {
    return (
      <Link href="/login" aria-label={t.nav.login} className="flex flex-col items-center justify-center gap-0.5 min-h-11 min-w-11 text-ink hover:text-brand px-2">
        <LuUser className="h-6 w-6" />
        <span className="text-[11px] font-medium hidden sm:block">{t.nav.login}</span>
      </Link>
    );
  }

  const first = (user.name ?? "").split(" ")[0] || t.nav.account;
  const item = "flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-paper text-[15px]";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="relative flex flex-col items-center justify-center gap-0.5 min-h-11 min-w-11 text-ink hover:text-brand px-2"
      >
        <LuUser className="h-6 w-6" />
        <span className="text-[11px] font-medium hidden sm:flex items-center gap-0.5 max-w-[84px] truncate">
          {first}
          <LuChevronDown className="h-3 w-3" />
        </span>
        {unread > 0 && <span className="absolute top-0 end-2 h-2.5 w-2.5 rounded-full bg-sale ring-2 ring-white" />}
      </button>
      {open && (
        <div className="absolute end-0 top-full mt-2 w-60 panel p-1.5 shadow-xl shadow-ink/10 z-50" onClick={() => setOpen(false)}>
          <Link href="/account" className={item}>
            <LuPackage className="h-[18px] w-[18px]" /> {t.nav.myOrders}
          </Link>
          <Link href="/wishlist" className={item}>
            <LuHeart className="h-[18px] w-[18px]" /> {t.nav.wishlist}
          </Link>
          <Link href="/notifications" className={item}>
            <LuBell className="h-[18px] w-[18px]" /> {t.nav.notifications}
            {unread > 0 && <span className="ms-auto badge bg-sale text-white">{unread}</span>}
          </Link>
          {user.role === "COURIER" && (
            <Link href="/courier" className={item}>
              <LuBike className="h-[18px] w-[18px]" /> {t.nav.courierDashboard}
            </Link>
          )}
          {traders && (user.role === "SELLER" || user.role === "OWNER") && (
            <Link href="/seller" className={item}>
              <LuStore className="h-[18px] w-[18px]" /> {t.nav.sellerDashboard}
            </Link>
          )}
          {(user.role === "OWNER" || user.role === "STAFF") && (
            <Link href="/admin" className={item}>
              <LuLayoutDashboard className="h-[18px] w-[18px]" /> {t.nav.adminDashboard}
            </Link>
          )}
          <Link href="/account/security" className={item}>
            <LuShieldCheck className="h-[18px] w-[18px]" /> {t.nav.security}
          </Link>
          <div className="my-1 border-t border-line" />
          <button type="button" onClick={() => signOut({ callbackUrl: "/" })} className={`${item} w-full text-start text-sale`}>
            <LuLogOut className="h-[18px] w-[18px]" /> {t.nav.logout}
          </button>
        </div>
      )}
    </div>
  );
}
