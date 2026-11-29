import Link from "next/link";
import { LuArrowRight } from "react-icons/lu";
import { cn } from "@/lib/utils";

export default function SectionHead({
  title,
  text,
  href,
  linkLabel,
  tone = "dark",
}: {
  title: string;
  text?: string;
  href?: string;
  linkLabel?: string;
  tone?: "dark" | "light";
}) {
  return (
    <div className="flex items-end justify-between gap-6 mb-6">
      <div className="max-w-2xl">
        <h2 className={cn("section-title", tone === "light" && "text-white")}>{title}</h2>
        {text && <p className={cn("mt-1.5 text-[15px]", tone === "light" ? "text-white/70" : "text-ink-soft")}>{text}</p>}
      </div>
      {href && linkLabel && (
        <Link
          href={href}
          className={cn(
            "shrink-0 inline-flex items-center gap-1.5 text-sm font-medium",
            tone === "light" ? "text-copper-light hover:text-white" : "text-brand hover:text-brand-dark"
          )}
        >
          {linkLabel}
          <LuArrowRight className="h-4 w-4 rtl:rotate-180" />
        </Link>
      )}
    </div>
  );
}
