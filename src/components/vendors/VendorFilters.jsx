import { useNavigate } from "@tanstack/react-router";

export function VendorFilters({ communes, search, count }) {
  const navigate = useNavigate();

  const apply = (patch) =>
    navigate({
      to: "/vendeurs",
      search: { ...search, ...patch },
    });

  return (
    <form
      className="card grid gap-[var(--s4)] p-[var(--s4)] md:grid-cols-[1.4fr_1fr_1fr_auto] md:items-end"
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
        <div className="relative">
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

      <div className="flex flex-col gap-[var(--s2)]">
        <button type="submit" className="btn btn-primary">
          Filtrer
        </button>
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
            checked={Boolean(search.open)}
            onChange={(event) => apply({ open: event.target.checked || undefined })}
          />
          Ouvert maintenant
        </label>
      </div>

      <p className="text-[0.9rem] text-[var(--gris)] md:col-span-4" role="status">
        {count === 0
          ? "Aucun professionnel ne correspond à ces filtres."
          : `${count} professionnel${count > 1 ? "s" : ""} affiché${count > 1 ? "s" : ""}.`}
      </p>
    </form>
  );
}