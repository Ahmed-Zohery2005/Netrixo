"use client";

import Link from "next/link";
import { LuShoppingCart } from "react-icons/lu";
import { useI18n } from "@/components/providers/I18nProvider";
import { useHydrated } from "@/lib/hooks";
import { cartCount, useCart } from "@/lib/stores/cart";

export default function CartButton() {
  const { t } = useI18n();
  const lines = useCart((s) => s.lines);
  const ready = useHydrated();
  const count = ready ? cartCount(lines) : 0;

  return (
    <Link href="/cart" className="relative flex flex-col items-center justify-center gap-0.5 min-h-11 min-w-11 text-ink hover:text-brand px-2" aria-label={t.nav.cart}>
      <LuShoppingCart className="h-6 w-6" />
      <span className="text-[11px] font-medium hidden sm:block">{t.nav.cart}</span>
      {count > 0 && (
        <span className="absolute -top-1.5 end-0 min-w-5 h-5 px-1 rounded-full bg-copper text-ink text-[11px] font-bold grid place-items-center">
          {count}
        </span>
      )}
    </Link>
  );
}
