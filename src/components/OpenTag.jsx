export function OpenTag({ open, label }) {
  return (
    <span className="inline-flex items-center gap-[var(--s2)] text-[0.85rem] font-bold">
      <span
        className="inline-block h-[8px] w-[8px]"
        style={{ background: open ? "var(--piment)" : "var(--trait)" }}
        aria-hidden="true"
      />
      <span style={{ color: open ? "var(--piment)" : "var(--gris)" }}>
        {label || (open ? "Ouvert" : "Fermé")}
      </span>
    </span>
  );
}