"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export default function NavLink({ href, exact, children }: { href: string; exact?: boolean; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 px-3 h-10 rounded-[10px] text-[15px] transition-colors",
        active ? "bg-solder text-white" : "text-ink-soft hover:bg-paper hover:text-ink"
      )}
    >
      {children}
    </Link>
  );
}
