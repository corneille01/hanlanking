export function SectionHeading({ title, intro, action, id, wide = false }) {
  return (
    <div className="flex flex-col items-center gap-[var(--s4)] border-b border-[var(--filet)] pb-[var(--s4)] text-center md:flex-row md:items-end md:justify-between md:text-left">
      <div className={wide ? "w-full" : undefined}>
        <h2
          id={id}
          className="equilibre font-titre text-[clamp(1.5rem,3.4vw,2.2rem)] font-extrabold uppercase tracking-[0.01em]"
        >
          {title}
        </h2>
        {intro ? (
          <p className={`mx-auto mt-[var(--s2)] text-gris md:mx-0 ${wide ? "" : "max-w-[var(--mesure)]"}`}>
            {intro}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}