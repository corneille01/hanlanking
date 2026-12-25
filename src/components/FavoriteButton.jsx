import { useFavorites } from "@/lib/FavoritesContext";

/** Bouton favori, à placer hors de tout lien pour rester valide en HTML. */
export function FavoriteButton({ vendorId, name, className = "" }) {
  const { has, toggle } = useFavorites();
  const active = has(vendorId);

  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={active ? `Retirer ${name} des favoris` : `Ajouter ${name} aux favoris`}
      title={active ? "Retirer des favoris" : "Ajouter aux favoris"}
      onClick={() => toggle(vendorId)}
      className={`inline-flex h-[var(--cible-min)] w-[var(--cible-min)] items-center justify-center border border-[var(--filet)] bg-[var(--surface)] text-[1rem] hover:bg-[var(--cendre-2)] ${className}`}
      style={{ color: active ? "var(--kpete)" : "var(--gris)" }}
    >
      <i className={active ? "fa-solid fa-heart" : "fa-regular fa-heart"} aria-hidden="true" />
    </button>
  );
}