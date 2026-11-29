import type { Dictionary } from "@/lib/i18n/dictionaries/en";

const C = {
  DRAFT: "bg-paper text-ink-mute border border-line",
  PENDING: "bg-copper-tint text-[#8a560f]",
  APPROVED: "bg-[#E4F5EC] text-ok",
  REJECTED: "bg-sale/10 text-sale",
  SUSPENDED: "bg-sale/10 text-sale",
} as const;

export function ProductStatusBadge({ status, t }: { status: "DRAFT" | "PENDING" | "APPROVED" | "REJECTED"; t: Dictionary }) {
  return <span className={`badge ${C[status]}`}>{t.dashboard.productStatus[status]}</span>;
}

export function SellerStatusBadge({ status, t }: { status: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED"; t: Dictionary }) {
  return <span className={`badge ${C[status]}`}>{t.dashboard.sellerStatus[status]}</span>;
}
