export function EmptyState({ title, text, action }) {
  return (
    <div className="card flex flex-col items-start gap-[var(--s3)] border-t-4 border-t-[var(--chocolat)] p-[var(--s5)] text-start">
      <h2 className="font-titre text-[1.25rem]">{title}</h2>
      {text ? <p className="max-w-[var(--mesure)] text-[var(--gris)]">{text}</p> : null}
      {action}
    </div>
  );
}