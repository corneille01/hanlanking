import { useNavigate } from "@tanstack/react-router";
import { PART_LABELS } from "@/lib/menu";
import { ALL_COMMUNES } from "@/lib/benin-geo";
import { VoiceInput } from "@/components/a11y/VoiceInput";
import { SingleSelectSheet } from "@/components/forms/SingleSelectSheet";

/**
 * Recherche guidée : ville ou localité et quartier d'abord, commune ensuite,
 * puis catégorie de produits, mode de réception et disponibilité.
 */
export function VendorFilters({ cities, quartiers, search, count, onLocate, geoMessage }) {
  const navigate = useNavigate();

  const apply = (patch) => navigate({ to: "/vendeurs", search: { ...search, ...patch }, resetScroll: false });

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
        <label className="label" htmlFor="filtre-commune">
          Commune
        </label>
        <SingleSelectSheet
          id="filtre-commune"
          label="Commune"
          placeholder="Toutes les communes"
          value={search.commune || ""}
          onChange={(next) => apply({ commune: next || undefined })}
          options={[
            { value: "", label: "Toutes les communes" },
            ...ALL_COMMUNES.map(({ name }) => name)
              .sort((a, b) => a.localeCompare(b, "fr"))
              .map((name) => ({ value: name, label: name })),
          ]}
        />
      </div>

      <details
        className="md:col-span-2 lg:col-span-3"
        open={Boolean(search.city || search.quartier || search.category || search.mode) || undefined}
      >
        <summary className="lien cursor-pointer py-[var(--s2)]">Plus de filtres</summary>
        <div className="mt-[var(--s3)] grid gap-[var(--s4)] md:grid-cols-2">
      <div>
        <label className="label" htmlFor="filtre-ville">
          Ville ou localité
        </label>
        <SingleSelectSheet
          id="filtre-ville"
          label="Ville ou localité"
          placeholder="Toutes les villes"
          value={search.city || ""}
          onChange={(next) => apply({ city: next || undefined })}
          options={[
            { value: "", label: "Toutes les villes" },
            ...cities.map((city) => ({ value: city, label: city })),
          ]}
        />
      </div>

      <div>
        <label className="label" htmlFor="filtre-quartier">
          Quartier
        </label>
        <SingleSelectSheet
          id="filtre-quartier"
          label="Quartier"
          placeholder="Tous les quartiers"
          value={search.quartier || ""}
          onChange={(next) => apply({ quartier: next || undefined })}
          options={[
            { value: "", label: "Tous les quartiers" },
            ...quartiers.map((quartier) => ({ value: quartier, label: quartier })),
          ]}
        />
      </div>

      <div>
        <label className="label" htmlFor="filtre-categorie">
          Catégorie de produits
        </label>
        <SingleSelectSheet
          id="filtre-categorie"
          label="Catégorie de produits"
          placeholder="Toutes les catégories"
          value={search.category || ""}
          onChange={(next) => apply({ category: next || undefined })}
          options={[
            { value: "", label: "Toutes les catégories" },
            ...Object.entries(PART_LABELS).map(([key, label]) => ({ value: key, label })),
          ]}
        />
      </div>

      <div>
        <label className="label" htmlFor="filtre-mode">
          Mode de réception
        </label>
        <SingleSelectSheet
          id="filtre-mode"
          label="Mode de réception"
          placeholder="Retrait ou livraison"
          value={search.mode || ""}
          onChange={(next) => apply({ mode: next || undefined })}
          options={[
            { value: "", label: "Retrait ou livraison" },
            { value: "retrait", label: "Retrait sur place" },
            { value: "livraison", label: "Livraison" },
          ]}
        />
      </div>

        </div>
      </details>

      <div className="flex flex-col gap-[var(--s2)] md:col-span-2 lg:col-span-3">
        <div className="flex flex-wrap items-center gap-x-[var(--s4)] gap-y-[var(--s2)]">
          {/* Sur téléphone, les deux actions principales se partagent la
              largeur : elles restent alignées et ne se chevauchent jamais. */}
          <div className="grid w-full grid-cols-2 gap-[var(--s2)] sm:flex sm:w-auto sm:flex-wrap">
            <button type="submit" className="btn btn-primary">
              Filtrer
            </button>
            <button type="button" className="btn btn-outline" onClick={onLocate}>
              <i className="fa-solid fa-location-crosshairs" aria-hidden="true" />
              Autour de moi
            </button>
          </div>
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
          <label className="flex min-h-[var(--cible-min)] items-center gap-[var(--s2)] text-[0.9rem]">
            <input
              type="checkbox"
              className="h-[20px] w-[20px]"
              checked={Boolean(search.crowns)}
              onChange={(event) => apply({ crowns: event.target.checked || undefined })}
            />
            Fait gagner des couronnes
          </label>
          <label className="flex min-h-[var(--cible-min)] items-center gap-[var(--s2)] text-[0.9rem]">
            <input
              type="checkbox"
              className="h-[20px] w-[20px]"
              checked={Boolean(search.crown_rewards)}
              onChange={(event) => apply({ crown_rewards: event.target.checked || undefined })}
            />
            Accepte les récompenses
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