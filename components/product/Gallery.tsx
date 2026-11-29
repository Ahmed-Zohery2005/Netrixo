"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export default function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const [active, setActive] = useState(0);
  return (
    <div className="flex flex-col gap-3">
      <div className="aspect-square overflow-hidden rounded-[18px] border border-line bg-white">
        <img src={images[active]} alt={alt} className="h-full w-full object-cover" />
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto scrollbar-none">
          {images.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`${i + 1}`}
              className={cn("h-20 w-20 shrink-0 overflow-hidden rounded-[10px] border-2", i === active ? "border-brand" : "border-transparent")}
            >
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
