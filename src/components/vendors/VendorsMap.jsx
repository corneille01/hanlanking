import { useEffect, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, useMap, useMapEvents } from "react-leaflet";
import { clusterByPixel } from "@/lib/cluster";
import { Link } from "@tanstack/react-router";
import { MapSizing, MapTiles } from "@/components/vendors/MapSupport";
import { formatXof } from "@/lib/format";
import { PORTO_NOVO, positionOf } from "@/lib/geo-bounds";
import "leaflet/dist/leaflet.css";

/**
 * Marqueur géographique classique : goutte rouge, liseré blanc, point central.
 * Dessiné en SVG pour ne dépendre d'aucune image externe.
 */
const pinIcon = (active) =>
  L.divIcon({
    className: "hanlan-pin",
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="${active ? 34 : 28}" height="${
      active ? 46 : 38
    }" viewBox="0 0 24 32" aria-hidden="true"><path d="M12 0C5.37 0 0 5.37 0 12c0 8.5 12 20 12 20s12-11.5 12-20C24 5.37 18.63 0 12 0z" fill="#d21f1f" stroke="#ffffff" stroke-width="1.6"/><circle cx="12" cy="12" r="4.5" fill="#ffffff"/></svg>`,
    iconSize: [active ? 34 : 28, active ? 46 : 38],
    iconAnchor: [active ? 17 : 14, active ? 46 : 38],
  });

function FitPoints({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    // Recadre aussi quand une recherche change les résultats.
    if (points.length === 1) map.setView(points[0], 13);
    else map.fitBounds(points, { padding: [40, 40], maxZoom: 14 });
  }, [map, JSON.stringify(points)]);
  return null;
}

function ClusteredMarkers({ located, current, onPick }) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  // Au zoom maximal, on n'agrège plus pour que chaque repère reste accessible.
  const groups = zoom >= 17 ? located.map((item) => [item]) : clusterByPixel(located, (point) => map.project(point, zoom));

  return groups.map((group) => {
    const [{ vendor, point }] = group;
    if (group.length === 1) {
      return (
        <Marker
          key={vendor.id}
          position={point}
          icon={pinIcon(vendor.id === current)}
          title={vendor.name}
          eventHandlers={{ click: () => onPick(vendor.id) }}
        />
      );
    }
    return (
      <Marker
        key={`groupe-${vendor.id}`}
        position={point}
        icon={clusterIcon(group.length)}
        title={`${group.length} professionnels`}
        eventHandlers={{ click: () => map.setView(point, Math.min(zoom + 2, 17)) }}
      />
    );
  });
}

const clusterIcon = (count) =>
  L.divIcon({
    className: "hanlan-pin",
    html: `<span style="display:flex;width:40px;height:40px;align-items:center;justify-content:center;border-radius:50%;background:#d21f1f;border:3px solid #fff;color:#fff;font-weight:700">${count}</span>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });

/**
 * Carte de l'annuaire : un repère rouge par professionnel réellement
 * géolocalisé au Bénin. Un clic sur un repère ouvre la fiche dans la page.
 */
export default function VendorsMap({ vendors, selectedId, onSelect }) {
  const [activeId, setActiveId] = useState("");

  const located = (vendors || [])
    .map((vendor) => ({ vendor, point: positionOf(vendor) }))
    .filter((item) => item.point);

  const points = located.map((item) => item.point);
  const current = activeId || selectedId;
  const active = located.find((item) => item.vendor.id === current)?.vendor || null;
  const center = active ? positionOf(active) : points[0] || PORTO_NOVO;

  return (
    <div>
      <div className="relative z-0 h-[320px] w-full overflow-hidden border border-[var(--filet)] bg-[var(--cendre-2)]">
        <MapContainer
          center={center}
          zoom={points.length ? 12 : 9}
          scrollWheelZoom={false}
          attributionControl
          style={{ height: "100%", width: "100%" }}
        >
          <MapTiles />
          <MapSizing />
          <FitPoints points={points} />
          <ClusteredMarkers
            located={located}
            current={current}
            onPick={(id) => {
              setActiveId(id);
              if (onSelect) onSelect(id);
            }}
          />
        </MapContainer>
      </div>

      {!points.length ? (
        <p className="aide mt-[var(--s2)]">
          Aucun professionnel géolocalisé ne correspond à ces filtres.
        </p>
      ) : null}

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
          Touchez un repère rouge pour afficher la fiche du professionnel ici même.
        </p>
      )}
    </div>
  );
}