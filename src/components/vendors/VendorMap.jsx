import { useEffect, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import { positionOf } from "@/lib/geo-bounds";
import "leaflet/dist/leaflet.css";

/** Marqueur classique : goutte rouge à liseré blanc. */
const pinIcon = () =>
  L.divIcon({
    className: "hanlan-pin",
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="34" height="46" viewBox="0 0 24 32" aria-hidden="true"><path d="M12 0C5.37 0 0 5.37 0 12c0 8.5 12 20 12 20s12-11.5 12-20C24 5.37 18.63 0 12 0z" fill="#d21f1f" stroke="#ffffff" stroke-width="1.6"/><circle cx="12" cy="12" r="4.5" fill="#ffffff"/></svg>`,
    iconSize: [34, 46],
    iconAnchor: [17, 46],
  });

const distanceKm = (from, to) => {
  const toRad = (value) => (value * Math.PI) / 180;
  const [lat1, lon1] = from;
  const [lat2, lon2] = to;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

function Resize() {
  const map = useMap();
  useEffect(() => {
    const invalidate = () => map.invalidateSize();
    const timer = setTimeout(invalidate, 120);
    const observer = new ResizeObserver(invalidate);
    const parent = map.getContainer()?.parentElement;
    if (parent) observer.observe(parent);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [map]);
  return null;
}

/** Position du professionnel sur une carte intégrée, sans sortir de la plateforme. */
export default function VendorMap({ vendor }) {
  const located = positionOf(vendor);
  const [position, setPosition] = useState(null);
  const [message, setMessage] = useState("");

  if (!located) {
    return (
      <div className="border border-[var(--filet)] bg-[var(--cendre-2)] p-[var(--s4)] text-[0.9rem] text-[var(--gris)]">
        Ce professionnel n'a pas encore déclaré de position sur la carte. Son adresse est indiquée
        ci-dessus.
      </div>
    );
  }

  const [lat, lng] = located;

  const locate = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setMessage("La géolocalisation n'est pas disponible sur cet appareil.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (result) => {
        setPosition([result.coords.latitude, result.coords.longitude]);
        setMessage("");
      },
      () =>
        setMessage(
          "Votre position n'a pas pu être obtenue. Vous pouvez la refuser : la fiche reste consultable.",
        ),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const distance = position ? distanceKm(position, [lat, lng]) : null;

  return (
    <div>
      <div className="relative z-0 h-[300px] w-full overflow-hidden border border-[var(--filet)] bg-[var(--cendre-2)]">
        <MapContainer
          center={[lat, lng]}
          zoom={15}
          scrollWheelZoom={false}
          attributionControl={false}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <Resize />
          <Marker position={[lat, lng]} icon={pinIcon()} title={vendor.name} />
        </MapContainer>
      </div>

      <div className="mt-[var(--s3)] flex flex-wrap items-center gap-[var(--s2)]">
        <button type="button" className="btn btn-outline text-[0.9rem]" onClick={locate}>
          <i className="fa-solid fa-location-crosshairs" aria-hidden="true" />
          Ma position
        </button>
        {distance !== null ? (
          <span className="text-[0.9rem] text-[var(--gris)]">
            Environ {distance < 1 ? `${Math.round(distance * 1000)} m` : `${distance.toFixed(1)} km`}{" "}
            de vous
          </span>
        ) : null}
      </div>

      {message ? <p className="aide mt-[var(--s2)]">{message}</p> : null}
      <p className="aide mt-[var(--s2)]">
        Les coordonnées sont déclarées par le professionnel et vérifiées lors de la validation du
        profil.
      </p>
    </div>
  );
}