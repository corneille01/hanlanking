export function EmptyState({ title, text, action }) {
  return (
    <div className="card flex flex-col items-center gap-[var(--s3)] p-[var(--s6)] text-center">
      <span className="inline-block h-[10px] w-[10px] bg-[var(--trait)]" aria-hidden="true" />
      <h2 className="font-titre text-[1.25rem]">{title}</h2>
      {text ? <p className="max-w-[var(--mesure)] text-[var(--gris)]">{text}</p> : null}
      {action}
    </div>
  );
}