/** Barre de catégories de la carte, défilement horizontal sur petit écran. */
export function MenuCategoryTabs({ items, active, onChange }) {
  return (
    <div
      role="tablist"
      aria-label="Catégories de la carte"
      className="-mx-[var(--s4)] border-y border-[var(--filet)] px-[var(--s4)] md:-mx-[var(--s6)] md:px-[var(--s6)]"
    >
      <div className="flex gap-[var(--s1)] overflow-x-auto py-[var(--s2)]">
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={active === item.key}
            className={`btn shrink-0 px-[var(--s3)] text-[0.9rem] ${
              active === item.key ? "btn-primary" : "btn-outline"
            }`}
            onClick={() => onChange(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}