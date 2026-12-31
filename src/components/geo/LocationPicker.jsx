import { lazy, Suspense, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { BENIN_BOUNDS, isInBenin } from "@/lib/geo-bounds";

const PickerMap = lazy(() => import("@/components/geo/PickerMap"));

/**
 * Choix d'un emplacement : recherche par mot clé, position de l'appareil ou clic
 * sur la carte. `value` et `onChange` : [latitude, longitude] ou null.
 */
export function LocationPicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [message, setMessage] = useState("");

  const pick = (point) => {
    if (!isInBenin(point[0], point[1])) return setMessage("Cet emplacement n'est pas au Bénin.");
    setDraft(point);
    setResults([]);
    setMessage("Emplacement repéré : validez pour l'enregistrer.");
  };

  const search = async () => {
    if (!query.trim()) return;
    setMessage("Recherche…");
    try {
      const { minLng, maxLat, maxLng, minLat } = BENIN_BOUNDS;
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=bj&viewbox=${minLng},${maxLat},${maxLng},${minLat}&q=${encodeURIComponent(query)}`,
      );
      if (!response.ok) throw new Error();
      const found = await response.json();
      setResults(found);
      setMessage(found.length ? "" : "Aucun lieu trouvé. Touchez directement la carte.");
    } catch {
      setMessage("Recherche indisponible. Touchez directement la carte.");
    }
  };

  const locate = () => {
    if (!navigator.geolocation) return setMessage("La géolocalisation n'est pas disponible sur cet appareil.");
    setMessage("Recherche de votre position…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => pick([coords.latitude, coords.longitude]),
      () => setMessage("Position refusée ou indisponible."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-center gap-[var(--s2)]">
        <button type="button" className="btn btn-outline text-[0.9rem]" onClick={() => { setDraft(value); setMessage(""); setOpen(!open); }} aria-expanded={open}>
          <i className="fa-solid fa-map-location-dot" aria-hidden="true" />
          Choisir sur la carte
        </button>
        <span className="text-[0.9rem] text-[var(--gris)]">
          {value ? `${value[0].toFixed(5)}, ${value[1].toFixed(5)}` : "Aucune position enregistrée"}
        </span>
      </div>

      {open ? (
        <div className="mt-[var(--s3)] space-y-[var(--s2)]">
          <div className="flex flex-wrap gap-[var(--s2)]">
            <input
              type="search"
              className="field min-w-0 flex-1"
              aria-label="Rechercher un lieu"
              placeholder="Quartier, rue, repère"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); search(); } }}
            />
            <button type="button" className="btn btn-outline" onClick={search}>Chercher</button>
            <button type="button" className="btn btn-outline" onClick={locate}>
              <i className="fa-solid fa-location-crosshairs" aria-hidden="true" />
              Utiliser ma position
            </button>
          </div>
          {results.length ? (
            <ul className="divide-y divide-[var(--filet)] border border-[var(--filet)] text-left">
              {results.map((item) => (
                <li key={item.place_id}>
                  <button type="button" className="min-h-[var(--cible-min)] w-full px-[var(--s3)] text-left text-[0.9rem]" onClick={() => pick([Number(item.lat), Number(item.lon)])}>
                    {item.display_name}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="relative z-0 h-[320px] border border-[var(--filet)]">
            <ClientOnly>
              <Suspense fallback={null}>
                <PickerMap point={draft} onPick={pick} />
              </Suspense>
            </ClientOnly>
          </div>
          <div className="flex justify-center gap-[var(--s2)]">
            <button type="button" className="btn btn-primary" disabled={!draft} onClick={() => { onChange(draft); setOpen(false); }}>Valider</button>
            <button type="button" className="btn btn-quiet" onClick={() => setOpen(false)}>Annuler</button>
          </div>
        </div>
      ) : null}
      {message ? <p className="aide mt-[var(--s2)]" role="status">{message}</p> : null}
    </div>
  );
}
