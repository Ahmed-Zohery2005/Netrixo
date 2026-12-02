"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

// Ignore tiny movements so the bar does not flicker on a shaky thumb or trackpad.
const THRESHOLD = 10;

/**
 * Sticky header that slides away while the visitor scrolls down and comes back
 * as soon as they scroll up. It always stays visible near the top of the page,
 * and while something inside it is in use (the search box, an open menu or the
 * category drawer).
 *
 * It also publishes its visible height as the CSS variable --hdr, so sticky
 * side panels can sit right under it and move up when it hides.
 */
export default function HeaderShell({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const hiddenRef = useRef(false);
  const [hidden, setHidden] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    let lastY = Math.max(0, window.scrollY);
    let frame = 0;

    const publish = () => root.style.setProperty("--hdr", hiddenRef.current ? "0px" : `${el.offsetHeight}px`);
    const set = (next: boolean) => {
      if (next === hiddenRef.current) return;
      hiddenRef.current = next;
      setHidden(next);
      publish();
    };
    const inUse = () => el.contains(document.activeElement) || !!el.querySelector('[aria-expanded="true"], [role="dialog"]');

    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      if (y <= el.offsetHeight) {
        set(false);
        lastY = y;
        return;
      }
      const dy = y - lastY;
      if (Math.abs(dy) < THRESHOLD) return;
      if (dy > 0) {
        if (!inUse()) set(true);
      } else {
        set(false);
      }
      lastY = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const show = () => set(false);

    window.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("focusin", show);
    const ro = new ResizeObserver(publish);
    ro.observe(el);
    publish();

    return () => {
      window.removeEventListener("scroll", onScroll);
      el.removeEventListener("focusin", show);
      ro.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // A new page always starts with the header in view.
  useEffect(() => {
    hiddenRef.current = false;
    setHidden(false);
    ref.current && document.documentElement.style.setProperty("--hdr", `${ref.current.offsetHeight}px`);
  }, [pathname]);

  return (
    <header
      ref={ref}
      // No transform at all while shown: a transform would trap the fixed category drawer inside the header.
      className={cn(
        "bg-white sticky top-0 z-30 transition-transform duration-300 ease-out motion-reduce:transition-none",
        hidden && "-translate-y-full shadow-none"
      )}
      data-hidden={hidden ? "true" : undefined}
    >
      {children}
    </header>
  );
}
