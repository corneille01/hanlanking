export function SectionHeading({ title, intro, action, id, fullWidth = false }) {
  // Sans bouton à droite, le titre reste centré sur grand écran aussi.
  const side = action ? "md:flex-row md:items-end md:justify-between md:text-left" : "";
  return (
    <div
      className={`flex flex-col items-center gap-[var(--s4)] border-b border-[var(--filet)] pb-[var(--s4)] text-center ${side}`}
    >
      <div className={fullWidth ? "w-full min-w-0" : undefined}>
        <h2
          id={id}
          className="equilibre font-titre text-[clamp(1.5rem,3.4vw,2.2rem)] font-extrabold"
        >
          {title}
        </h2>
        {intro ? (
          <p className={fullWidth ? "mt-[var(--s2)] w-full text-[var(--gris)]" : `mx-auto mt-[var(--s2)] max-w-[var(--mesure)] text-[var(--gris)] ${action ? "md:mx-0" : ""}`}>
            {intro}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}