import { LuStar } from "react-icons/lu";

export default function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value.toFixed(1)} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <LuStar
          key={i}
          style={{ width: size, height: size }}
          className={i <= Math.round(value) ? "fill-copper text-copper" : "text-line fill-line"}
        />
      ))}
    </span>
  );
}
