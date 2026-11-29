export default function TextPage({ title, paragraphs, children }: { title: string; paragraphs?: string[]; children?: React.ReactNode }) {
  return (
    <div className="container pt-10">
      <article className="max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold">{title}</h1>
        {paragraphs && (
          <div className="mt-6 space-y-4 text-[17px] leading-8 text-ink-soft">
            {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          </div>
        )}
        {children}
      </article>
    </div>
  );
}
