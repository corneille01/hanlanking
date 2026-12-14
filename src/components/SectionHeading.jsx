export function SectionHeading({ title, intro, action, id }) {
  return (
    <div className="flex flex-col gap-[var(--s4)] border-b border-[var(--filet)] pb-[var(--s4)] md:flex-row md:items-end md:justify-between">
      <div>
        <h2 id={id} className="font-titre text-[clamp(1.6rem,3.4vw,2.35rem)]">
          {title}
        </h2>
        {intro ? (
          <p className="mt-[var(--s2)] max-w-[var(--mesure)] text-[var(--gris)]">{intro}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}