import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path d="M24 2.5 43 13.25v21.5L24 45.5 5 34.75v-21.5z" fill="#2457F5" />
      <path d="M16 33V15l16 18V15" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16" cy="33" r="3.3" fill="#F2B661" />
      <circle cx="32" cy="15" r="3.3" fill="#F2B661" />
    </svg>
  );
}

export default function Logo({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)} dir="ltr">
      <LogoMark className="h-9 w-9 shrink-0" />
      <span
        className={cn(
          "font-display text-[26px] font-semibold tracking-tight leading-none",
          tone === "dark" ? "text-ink" : "text-white"
        )}
      >
        netrixo
      </span>
    </span>
  );
}
