import { useNavigate } from "@tanstack/react-router";
import { PART_LABELS } from "@/lib/menu";
import { VoiceInput } from "@/components/a11y/VoiceInput";

/**
 * Recherche guidée : ville ou localité et quartier d'abord, commune ensuite,
 * puis catégorie de produits, mode de réception et disponibilité.
 */
export function VendorFilters({ communes, cities, quartiers, search, count, onLocate, geoMessage }) {
  const navigate = useNavigate();

  const apply = (patch) => navigate({ to: "/vendeurs", search: { ...search, ...patch } });

  return (
    <form
      className="card grid gap-[var(--s4)] p-[var(--s4)] md:grid-cols-2 lg:grid-cols-3"
      onSubmit={(event) => {
        event.preventDefault();
        const value = new FormData(event.currentTarget).get("q");
        apply({ q: value ? String(value).trim() : undefined });
      }}
    >
      <div>
        <label className="label" htmlFor="filtre-q">
          Recherche
        </label>
        <div className="flex items-center gap-[var(--s2)]">
          <div className="relative min-w-0 flex-1">
            <i
              className="fa-solid fa-magnifying-glass absolute left-[var(--s3)] top-1/2 -translate-y-1/2 text-[var(--gris)]"
              aria-hidden="true"
            />
            <input
              id="filtre-q"
              name="q"
              type="search"
              defaultValue={search.q || ""}
              className="field pl-[40px]"
              placeholder="Nom, quartier, métier"
            />
          </div>
          <VoiceInput
            label="Dicter la recherche"
            onText={(text) => apply({ q: text.trim() || undefined })}
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="filtre-ville">
          Ville ou localité
        </label>
        <select
          id="filtre-ville"
          className="field"
          value={search.city || ""}
          onChange={(event) => apply({ city: event.target.value || undefined })}
        >
          <option value="">Toutes les villes</option>
          {cities.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="filtre-quartier">
          Quartier
        </label>
        <select
          id="filtre-quartier"
          className="field"
          value={search.quartier || ""}
          onChange={(event) => apply({ quartier: event.target.value || undefined })}
        >
          <option value="">Tous les quartiers</option>
          {quartiers.map((quartier) => (
            <option key={quartier} value={quartier}>
              {quartier}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="filtre-commune">
          Commune
        </label>
        <select
          id="filtre-commune"
          className="field"
          value={search.commune || ""}
          onChange={(event) => apply({ commune: event.target.value || undefined })}
        >
          <option value="">Toutes les communes</option>
          {communes.map((commune) => (
            <option key={commune} value={commune}>
              {commune}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="filtre-categorie">
          Catégorie de produits
        </label>
        <select
          id="filtre-categorie"
          className="field"
          value={search.category || ""}
          onChange={(event) => apply({ category: event.target.value || undefined })}
        >
          <option value="">Toutes les catégories</option>
          {Object.entries(PART_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="filtre-mode">
          Mode de réception
        </label>
        <select
          id="filtre-mode"
          className="field"
          value={search.mode || ""}
          onChange={(event) => apply({ mode: event.target.value || undefined })}
        >
          <option value="">Retrait ou livraison</option>
          <option value="retrait">Retrait sur place</option>
          <option value="livraison">Livraison</option>
        </select>
      </div>

      <div className="flex flex-col gap-[var(--s2)] md:col-span-2 lg:col-span-3">
        <div className="flex flex-wrap items-center gap-x-[var(--s4)] gap-y-[var(--s2)]">
          <button type="submit" className="btn btn-primary">
            Filtrer
          </button>
          <button type="button" className="btn btn-outline" onClick={onLocate}>
            <i className="fa-solid fa-location-crosshairs" aria-hidden="true" />
            Autour de moi
          </button>
          <label className="flex min-h-[var(--cible-min)] items-center gap-[var(--s2)] text-[0.9rem]">
            <input
              type="checkbox"
              className="h-[20px] w-[20px]"
              checked={Boolean(search.open)}
              onChange={(event) => apply({ open: event.target.checked || undefined })}
            />
            Ouvert maintenant
          </label>
          <label className="flex min-h-[var(--cible-min)] items-center gap-[var(--s2)] text-[0.9rem]">
            <input
              type="checkbox"
              className="h-[20px] w-[20px]"
              checked={Boolean(search.accessible)}
              onChange={(event) => apply({ accessible: event.target.checked || undefined })}
            />
            Accès facile
          </label>
        </div>
        {geoMessage ? <p className="aide">{geoMessage}</p> : null}
      </div>

      <p className="text-[0.9rem] text-[var(--gris)] md:col-span-2 lg:col-span-3" role="status">
        {count === 0
          ? "Aucun professionnel ne correspond à ces filtres."
          : `${count} professionnel${count > 1 ? "s" : ""} affiché${count > 1 ? "s" : ""}.`}
      </p>
    </form>
  );
}