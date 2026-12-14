export function StatusBadge({ label, color }) {
  return (
    <span
      className="inline-flex items-center gap-[var(--s2)] border px-[var(--s2)] py-[2px] text-[0.8rem] font-bold"
      style={{ borderColor: color, color }}
    >
      <span className="inline-block h-[6px] w-[6px]" style={{ background: color }} aria-hidden="true" />
      {label}
    </span>
  );
}