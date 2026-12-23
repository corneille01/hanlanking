/** Sous-catégories de boissons, alignées horizontalement et défilantes. */
export function DrinkFamilyTabs({ families, active, onChange }) {
  if (families.length <= 1) return null;

  return (
    <div
      role="tablist"
      aria-label="Familles de boissons"
      className="mt-[var(--s3)] flex gap-[var(--s1)] overflow-x-auto pb-[var(--s1)]"
    >
      {families.map((family) => (
        <button
          key={family.key}
          type="button"
          role="tab"
          aria-selected={active === family.key}
          className={`btn shrink-0 px-[var(--s3)] text-[0.85rem] ${
            active === family.key ? "btn-gari" : "btn-outline"
          }`}
          onClick={() => onChange(family.key)}
        >
          {family.label}
        </button>
      ))}
    </div>
  );
}