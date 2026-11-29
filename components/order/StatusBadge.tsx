import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { cn } from "@/lib/utils";

const COLORS = {
  PENDING: "bg-copper-tint text-[#8a560f]",
  CONFIRMED: "bg-brand-tint text-brand-dark",
  SHIPPED: "bg-[#E8F2FF] text-[#1f5fae]",
  DELIVERED: "bg-[#E4F5EC] text-ok",
  CANCELLED: "bg-sale/10 text-sale",
} as const;

export default function StatusBadge({ status, t, className }: { status: keyof typeof COLORS; t: Dictionary; className?: string }) {
  return <span className={cn("badge text-[13px] px-2.5 py-1", COLORS[status], className)}>{t.order.statuses[status]}</span>;
}
