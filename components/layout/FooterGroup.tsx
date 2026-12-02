"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { LuChevronDown } from "react-icons/lu";

/**
 * A footer link group. On phones it folds into a tap-to-open row so the footer
 * is not a long wall of links; from tablet width up it is always open.
 */
export default function FooterGroup({ title, children }: { title: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [wide, setWide] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => {
      setWide(mq.matches);
      if (ref.current) ref.current.open = mq.matches;
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return (
    <details ref={ref} open className="group border-b border-white/10 md:border-0">
      <summary
        className="flex items-center justify-between gap-2 py-3 md:py-0 list-none cursor-pointer md:cursor-default [&::-webkit-details-marker]:hidden"
        onClick={(e) => {
          if (wide) e.preventDefault();
        }}
      >
        <h2 className="font-display text-base font-semibold text-copper-light">{title}</h2>
        <LuChevronDown className="h-4 w-4 text-white/60 transition-transform group-open:rotate-180 md:hidden" aria-hidden />
      </summary>
      <div className="pb-4 md:pb-0">{children}</div>
    </details>
  );
}
