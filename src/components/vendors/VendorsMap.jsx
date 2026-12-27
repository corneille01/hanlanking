import { useEffect, useState } from "react";
import { CircleMarker, MapContainer, TileLayer, useMap } from "react-leaflet";
import { Link } from "@tanstack/react-router";
import { formatXof } from "@/lib/format";
import "leaflet/dist/leaflet.css";

const hasPosition = (vendor) =>
  Number.isFinite(Number(vendor.latitude)) &&
  Number.isFinite(Number(vendor.longitude)) &&
  Math.abs(Number(vendor.latitude)) > 0 &&
  Math.abs(Number(vendor.longitude)) > 0;

/** Recalcule la taille des tuiles une fois le conteneur réellement affiché. */
function Resize() {
  const map = useMap();
  useEffect(() => {
    const invalidate = () => map.invalidateSize();
    const timer = setTimeout(invalidate, 120);
    const observer = new ResizeObserver(invalidate);
    const parent = map.getContainer()?.parentElement;
    if (parent) observer.observe(parent);
    window.addEventListener("resize", invalidate);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      window.removeEventListener("resize", invalidate);
    };
  }, [map]);
  return null;
}

function FitPoints({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) map.setView(points[0], 13);
    else map.fitBounds(points, { padding: [30, 30] });
  }, [map]);
  return null;
}

function Recenter({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, 14);
  }, [center, map]);
  return null;
}

/**
 * Carte de l'annuaire : un repère par professionnel géolocalisé. Un clic sur
 * un repère ouvre la fiche directement dans la page, sans quitter HANLAN.
 */
export default function VendorsMap({ vendors, selectedId, onSelect }) {
  const [activeId, setActiveId] = useState("");

  const located = (vendors || []).filter(hasPosition);

  if (!located.length) {
    return (
      <div className="flex h-[240px] items-center justify-center border border-[var(--filet)] bg-[var(--cendre-2)] p-[var(--s4)] text-center text-[0.9rem] text-[var(--gris)]">
        Aucun professionnel géolocalisé ne correspond à ces filtres.
      </div>
    );
  }

  const points = located.map((vendor) => [Number(vendor.latitude), Number(vendor.longitude)]);
  const current = activeId || selectedId;
  const active = located.find((vendor) => vendor.id === current) || null;
  const center = active
    ? [Number(active.latitude), Number(active.longitude)]
    : points[0];

  return (
    <div>
      <div className="relative z-0 h-[320px] w-full overflow-hidden border border-[var(--filet)] bg-[var(--cendre-2)]">
        <MapContainer
          center={center}
          zoom={12}
          scrollWheelZoom={false}
          attributionControl
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            attribution="OpenStreetMap"
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Resize />
          <FitPoints points={points} />
          <Recenter center={active ? center : null} />
          {located.map((vendor) => {
            const isActive = vendor.id === current;
            return (
              <CircleMarker
                key={vendor.id}
                center={[Number(vendor.latitude), Number(vendor.longitude)]}
                radius={isActive ? 13 : 9}
                pathOptions={{
                  color: "#ffffff",
                  fillColor: isActive ? "#e2501f" : "#d21f1f",
                  fillOpacity: 1,
                  weight: 3,
                }}
                eventHandlers={{
                  click: () => {
                    setActiveId(vendor.id);
                    if (onSelect) onSelect(vendor.id);
                  },
                }}
              />
            );
          })}
        </MapContainer>
      </div>

      {active ? (
        <div className="card mt-[var(--s2)] p-[var(--s3)]">
          <p className="break-words font-titre text-[1.05rem] font-bold">{active.name}</p>
          <p className="text-[0.9rem] text-[var(--gris)]">
            {[active.commune, active.quartier].filter(Boolean).join(" - ")}
          </p>
          {active.price_from_xof ? (
            <p className="mt-[var(--s1)] text-[0.9rem]">
              À partir de {formatXof(active.price_from_xof)}
            </p>
          ) : null}
          <Link
            to="/vendeurs/$slug"
            params={{ slug: active.slug }}
            className="btn btn-primary mt-[var(--s2)] w-full text-[0.9rem]"
          >
            Voir la fiche
          </Link>
        </div>
      ) : (
        <p className="aide mt-[var(--s2)]">
          Touchez un repère pour afficher la fiche du professionnel ici même.
        </p>
      )}
    </div>
  );
}