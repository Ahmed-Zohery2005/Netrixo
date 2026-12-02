import Link from "next/link";
import type { IconType } from "react-icons";
import { LuArrowLeft } from "react-icons/lu";
import NavLink from "./NavLink";

export type DashNavItem = { href: string; label: string; icon: IconType; badge?: number; exact?: boolean };

export default function DashboardShell({
  title,
  subtitle,
  nav,
  backLabel,
  children,
}: {
  title: string;
  subtitle?: string;
  nav: DashNavItem[];
  backLabel: string;
  children: React.ReactNode;
}) {
  return (
    <div className="container pt-6">
      <div className="grid lg:grid-cols-[240px_1fr] gap-6 items-start">
        <aside className="panel p-3 min-w-0 lg:sticky lg:top-[calc(var(--hdr,164px)+12px)] lg:transition-[top] lg:duration-300">
          <div className="px-3 py-2">
            <p className="font-display font-semibold text-lg leading-tight">{title}</p>
            {subtitle && <p className="text-sm text-ink-mute truncate">{subtitle}</p>}
          </div>
          <nav className="mt-2 flex lg:flex-col gap-1 overflow-x-auto scrollbar-none">
            {nav.map((n) => (
              <NavLink key={n.href} href={n.href} exact={n.exact}>
                <n.icon className="h-[18px] w-[18px] shrink-0" />
                <span className="whitespace-nowrap">{n.label}</span>
                {!!n.badge && <span className="ms-auto badge bg-copper text-ink">{n.badge}</span>}
              </NavLink>
            ))}
          </nav>
          <Link href="/" className="hidden lg:flex items-center gap-2 px-3 py-2 mt-3 text-sm text-ink-mute hover:text-ink">
            <LuArrowLeft className="h-4 w-4 ltr:rotate-0 rtl:rotate-180" /> {backLabel}
          </Link>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
