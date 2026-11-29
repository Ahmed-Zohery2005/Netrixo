"use client";

import toast from "react-hot-toast";
import { LuPlus, LuShoppingCart } from "react-icons/lu";
import { useI18n } from "@/components/providers/I18nProvider";
import { useCart } from "@/lib/stores/cart";
import { cn } from "@/lib/utils";

type Item = { id: string; slug: string; title: string; price: number; image: string; stock: number };

export default function AddToCartButton({
  item,
  quantity = 1,
  variant = "icon",
  className,
}: {
  item: Item;
  quantity?: number;
  variant?: "icon" | "full";
  className?: string;
}) {
  const { t } = useI18n();
  const add = useCart((s) => s.add);
  const disabled = item.stock <= 0;

  const onClick = () => {
    add(item, quantity);
    toast.success(t.common.added);
  };

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={t.common.addToCart}
        title={t.common.addToCart}
        className={cn(
          "h-10 w-10 shrink-0 rounded-[10px] grid place-items-center bg-ink text-white hover:bg-brand transition-colors disabled:bg-line disabled:text-ink-mute",
          className
        )}
      >
        <LuPlus className="h-5 w-5" />
      </button>
    );
  }

  return (
    <button type="button" onClick={onClick} disabled={disabled} className={cn("btn-primary h-12 text-base", className)}>
      <LuShoppingCart className="h-5 w-5" />
      {disabled ? t.common.outOfStock : t.common.addToCart}
    </button>
  );
}
