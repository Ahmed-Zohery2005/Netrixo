"use client";

import { useSession } from "next-auth/react";
import { useState, useTransition } from "react";
import toast from "react-hot-toast";
import { LuHeart } from "react-icons/lu";
import { toggleWishlist } from "@/app/actions/wishlist";
import { useI18n } from "@/components/providers/I18nProvider";
import { cn } from "@/lib/utils";

export default function WishlistButton({ productId, initial }: { productId: string; initial: boolean }) {
  const { t } = useI18n();
  const { status } = useSession();
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? t.product.removeWishlist : t.product.addWishlist}
      title={on ? t.product.removeWishlist : t.product.addWishlist}
      disabled={pending}
      onClick={() => {
        if (status !== "authenticated") {
          toast(t.product.wishlistLogin);
          return;
        }
        start(async () => {
          const res = await toggleWishlist(productId);
          if (res.ok) setOn(res.on);
        });
      }}
      className={cn("h-12 w-12 shrink-0 rounded-[10px] border grid place-items-center transition-colors", on ? "border-sale/30 bg-sale/5 text-sale" : "border-line bg-white text-ink hover:border-ink/40")}
    >
      <LuHeart className={cn("h-5 w-5", on && "fill-sale")} />
    </button>
  );
}
