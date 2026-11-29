export default function Loading() {
  return (
    <div className="container pt-8" aria-busy="true">
      <div className="h-48 rounded-[20px] bg-white border border-line animate-pulse" />
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="aspect-[3/4] rounded-card bg-white border border-line animate-pulse" />
        ))}
      </div>
    </div>
  );
}
