export function VerifiedBadge({ compact = false }) {
  return (
    <span className="inline-flex items-center gap-[var(--s1)] whitespace-nowrap text-[var(--lagune)]">
      <i className="fa-solid fa-circle-check text-[0.95em]" aria-hidden="true" />
      <span className="text-[0.8rem] font-bold">
        {compact ? "Vérifié" : "Profil vérifié"}
      </span>
    </span>
  );
}