"use client";

import { LuPrinter } from "react-icons/lu";

export default function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="btn-primary btn-sm">
      <LuPrinter className="h-4 w-4" /> {label}
    </button>
  );
}
