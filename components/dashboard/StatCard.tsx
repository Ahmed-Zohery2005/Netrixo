import Link from "next/link";
import { cn } from "@/lib/utils";

export default function StatCard({ label, value, href, tone = "plain" }: { label: string; value: string | number; href?: string; tone?: "plain" | "alert" }) {
  const inner = (
    <div className={cn("panel p-4 h-full", tone === "alert" && "border-copper/40 bg-copper-tint")}>
      <p className="text-sm text-ink-mute">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold">{value}</p>
    </div>
  );
  return href ? <Link href={href} className="block hover:opacity-90">{inner}</Link> : inner;
}
