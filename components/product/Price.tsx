import type { Locale } from "@/lib/i18n/config";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

export default function Price({
  price,
  compareAt,
  locale,
  size = "md",
  className,
}: {
  price: number;
  compareAt?: number | null;
  locale: Locale;
  size?: "md" | "lg";
  className?: string;
}) {
  return (
    <div className={cn("flex items-baseline flex-wrap gap-x-2", className)}>
      <span className={cn("font-display font-semibold text-ink", size === "lg" ? "text-3xl" : "text-[17px]")}>
        {formatPrice(price, locale)}
      </span>
      {compareAt && compareAt > price ? (
        <span className={cn("text-ink-mute line-through", size === "lg" ? "text-lg" : "text-[13px]")}>
          {formatPrice(compareAt, locale)}
        </span>
      ) : null}
    </div>
  );
}
