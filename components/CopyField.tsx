"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { LuCheck, LuCopy } from "react-icons/lu";

/** A value the customer has to type somewhere else (a transfer number, an amount), with a copy button and a toast. */
export default function CopyField({ label, value, copy, copied, ltr = false }: { label: string; value: string; copy: string; copied: string; ltr?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <div className="rounded-[10px] border border-copper/35 bg-white/70 px-3 py-2.5">
      <p className="text-xs text-ink-mute">{label}</p>
      <div className="mt-1 flex items-center gap-2">
        <span dir={ltr ? "ltr" : undefined} className={`${ltr ? "mono " : ""}text-[15px] font-medium truncate flex-1`}>{value}</span>
        <button
          type="button"
          className="btn-ghost btn-sm shrink-0 gap-1"
          aria-label={`${copy}: ${label}`}
          onClick={() => {
            navigator.clipboard
              ?.writeText(value)
              .then(() => {
                setDone(true);
                toast.success(copied);
                setTimeout(() => setDone(false), 1800);
              })
              .catch(() => {});
          }}
        >
          {done ? <LuCheck className="h-3.5 w-3.5 text-ok" /> : <LuCopy className="h-3.5 w-3.5" />}
          {done ? copied : copy}
        </button>
      </div>
    </div>
  );
}
