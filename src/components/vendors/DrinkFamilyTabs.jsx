import { useRef } from "react";

/**
 * Familles de boissons alignées horizontalement, avec flèches de défilement.
 * Seule la famille active affiche ses produits (voir MenuComposer).
 */
export function DrinkFamilyTabs({ families, active, onChange }) {
  const scroller = useRef(null);

  if (families.length <= 1) return null;

  const scrollBy = (delta) => {
    if (scroller.current) scroller.current.scrollBy({ left: delta, behavior: "smooth" });
  };

  return (
    <div className="mt-[var(--s3)] flex items-center gap-[var(--s1)]">
      <button
        type="button"
        className="btn btn-outline h-[var(--cible-min)] w-[var(--cible-min)] shrink-0 px-0"
        aria-label="Faire défiler les familles de boissons vers la gauche"
        onClick={() => scrollBy(-160)}
      >
        <i className="fa-solid fa-chevron-left" aria-hidden="true" />
      </button>

      <div
        ref={scroller}
        role="tablist"
        aria-label="Familles de boissons"
        className="flex min-w-0 flex-1 gap-[var(--s1)] overflow-x-auto py-[2px]"
      >
        {families.map((family) => (
          <button
            key={family.key}
            type="button"
            role="tab"
            aria-selected={active === family.key}
            className={`btn shrink-0 px-[var(--s3)] text-[0.875rem] ${
              active === family.key ? "btn-gari" : "btn-outline"
            }`}
            onClick={() => onChange(family.key)}
          >
            {family.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="btn btn-outline h-[var(--cible-min)] w-[var(--cible-min)] shrink-0 px-0"
        aria-label="Faire défiler les familles de boissons vers la droite"
        onClick={() => scrollBy(160)}
      >
        <i className="fa-solid fa-chevron-right" aria-hidden="true" />
      </button>
    </div>
  );
}