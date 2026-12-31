import { useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, useMap, useMapEvents } from "react-leaflet";
import { MapSizing, MapTiles } from "@/components/vendors/MapSupport";
import "leaflet/dist/leaflet.css";

const pin = L.divIcon({
  className: "hanlan-pin",
  html: '<span style="display:block;width:22px;height:22px;border-radius:50%;background:#d21f1f;border:3px solid #fff"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

function Picker({ point, onChange }) {
  useMapEvents({ click: (event) => onChange([event.latlng.lat, event.latlng.lng]) });
  const map = useMap();
  if (point && !map.getBounds().contains(point)) map.setView(point, 16);
  return point ? <Marker position={point} icon={pin} /> : null;
}

/** Recherche, position actuelle ou appui sur la carte, puis validation. */
export default function LocationMap({ initial, onValidate, onClose }) {
  const [point, setPoint] = useState(initial);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");

  async function search() {
    if (!query.trim()) return;
    setMessage("Recherche…");
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=bj&q=${encodeURIComponent(query)}`;
      const [found] = await (await fetch(url)).json();
      if (!found) return setMessage("Aucun résultat. Appuyez directement sur la carte.");
      setPoint([Number(found.lat), Number(found.lon)]);
      setMessage("");
    } catch {
      setMessage("Recherche indisponible. Appuyez directement sur la carte.");
    }
  }

  const locate = () =>
    navigator.geolocation?.getCurrentPosition(
      ({ coords }) => setPoint([coords.latitude, coords.longitude]),
      () => setMessage("Position refusée ou indisponible."),
      { enableHighAccuracy: true, timeout: 10000 },
    );

  return (
    <div role="dialog" aria-modal="true" aria-label="Choisir l'emplacement" className="fixed inset-0 z-[1000] flex flex-col gap-2 bg-[var(--cendre)] p-[var(--s3)]">
      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          className="field min-w-0 flex-1"
          placeholder="Rue, quartier, lieu connu"
          aria-label="Rechercher un lieu"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              search();
            }
          }}
        />
        <button type="button" className="btn btn-primary" onClick={search}>Rechercher</button>
        <button type="button" className="btn btn-outline" onClick={locate}>Ma position</button>
      </div>
      {message ? <p role="status">{message}</p> : null}
      <div className="min-h-0 flex-1">
        <MapContainer center={initial || [6.4969, 2.6289]} zoom={13} style={{ height: "100%" }}>
          <MapTiles />
          <MapSizing />
          <Picker point={point} onChange={setPoint} />
        </MapContainer>
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" className="btn btn-quiet" onClick={onClose}>Annuler</button>
        <button type="button" className="btn btn-primary" disabled={!point} onClick={() => onValidate(point)}>
          Valider cet emplacement
        </button>
      </div>
    </div>
  );
}
