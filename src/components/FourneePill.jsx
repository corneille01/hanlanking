export function FourneePill({ since, onImage = false }) {
  return (
    <span
      className={
        onImage
          ? "inline-flex items-center gap-[var(--s2)] bg-[var(--voile)] px-[var(--s3)] py-[var(--s1)] text-[0.82rem] font-bold text-[var(--blanc)]"
          : "inline-flex items-center gap-[var(--s2)] border border-[var(--filet)] bg-[var(--surface)] px-[var(--s3)] py-[var(--s1)] text-[0.82rem] font-bold text-[var(--charbon)]"
      }
    >
      <span className="braise" aria-hidden="true" />
      Fournée en cours
      {since ? <span className="font-normal opacity-90">· {since}</span> : null}
    </span>
  );
}