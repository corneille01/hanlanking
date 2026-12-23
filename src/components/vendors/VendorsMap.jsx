import { useEffect } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function FitPoints({ points }) {
  const map = useMap();

  useEffect(() => {
    if (points.length === 1) map.setView(points[0], 13);
    else if (points.length > 1) map.fitBounds(points, { padding: [30, 30] });
  }, []);

  return null;
}

function Recenter({ center }) {
  const map = useMap();

  useEffect(() => {
    if (center) map.setView(center, 14);
  }, [center]);

  return null;
}

/**
 * Carte de l'annuaire : un repère par professionnel géolocalisé.
 * Le repère sélectionné (survol d'une fiche ou clic) est mis en avant, et un
 * clic sur un repère fait défiler la liste jusqu'à la fiche correspondante.
 */
export default function VendorsMap({ vendors, selectedId, onSelect }) {
  const located = vendors.filter(
    (vendor) => Number(vendor.latitude) && Number(vendor.longitude),
  );

  if (!located.length) {
    return (
      <div className="flex h-[240px] items-center justify-center border border-[var(--filet)] bg-[var(--cendre-2)] p-[var(--s4)] text-center text-[0.9rem] text-[var(--gris)]">
        Aucun professionnel géolocalisé ne correspond à ces filtres.
      </div>
    );
  }

  const points = located.map((vendor) => [Number(vendor.latitude), Number(vendor.longitude)]);
  const selected = located.find((vendor) => vendor.id === selectedId) || null;
  const center = selected
    ? [Number(selected.latitude), Number(selected.longitude)]
    : points[0];

  return (
    <div className="h-[320px] w-full border border-[var(--filet)]">
      <MapContainer
        center={center}
        zoom={12}
        scrollWheelZoom={false}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitPoints points={points} />
        <Recenter center={selected ? center : null} />
        {located.map((vendor) => {
          const active = vendor.id === selectedId;
          return (
            <CircleMarker
              key={vendor.id}
              center={[Number(vendor.latitude), Number(vendor.longitude)]}
              radius={active ? 12 : 8}
              pathOptions={{
                color: active ? "#e2501f" : "#6b1624",
                fillColor: active ? "#e2501f" : "#6b1624",
                fillOpacity: 1,
              }}
              eventHandlers={{ click: () => onSelect(vendor.id) }}
            >
              <Popup>
                <strong>{vendor.name}</strong>
                <br />
                {vendor.commune}
                {vendor.quartier ? ` · ${vendor.quartier}` : ""}
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}