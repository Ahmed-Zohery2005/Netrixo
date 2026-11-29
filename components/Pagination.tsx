import Link from "next/link";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { fmt } from "@/lib/i18n/format";

export default function Pagination({
  page,
  pages,
  hrefFor,
  t,
}: {
  page: number;
  pages: number;
  hrefFor: (p: number) => string;
  t: Dictionary;
}) {
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  const cls = "h-10 min-w-10 px-3 inline-flex items-center justify-center rounded-[10px] border text-sm";
  return (
    <nav className="mt-10 flex items-center justify-center gap-1.5" aria-label={fmt(t.common.page, { page, pages })}>
      {page > 1 && (
        <Link href={hrefFor(page - 1)} className={`${cls} border-line bg-white hover:border-ink/40`} aria-label={t.common.previous}>
          <LuChevronLeft className="h-4 w-4 rtl:rotate-180" />
        </Link>
      )}
      {nums.map((n, i) => (
        <span key={n} className="contents">
          {i > 0 && n - nums[i - 1] > 1 && <span className="px-1 text-ink-mute">…</span>}
          <Link
            href={hrefFor(n)}
            aria-current={n === page ? "page" : undefined}
            className={`${cls} ${n === page ? "bg-ink text-white border-ink" : "bg-white border-line hover:border-ink/40"}`}
          >
            {n}
          </Link>
        </span>
      ))}
      {page < pages && (
        <Link href={hrefFor(page + 1)} className={`${cls} border-line bg-white hover:border-ink/40`} aria-label={t.common.next}>
          <LuChevronRight className="h-4 w-4 rtl:rotate-180" />
        </Link>
      )}
    </nav>
  );
}
