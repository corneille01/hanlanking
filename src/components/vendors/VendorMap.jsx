import { useEffect, useState } from "react";
import { CircleMarker, MapContainer, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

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
  const lat = Number(vendor.latitude);
  const lng = Number(vendor.longitude);
  const located = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) > 0;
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
          <CircleMarker
            center={[lat, lng]}
            radius={12}
            pathOptions={{
              color: "#ffffff",
              fillColor: "#d21f1f",
              fillOpacity: 1,
              weight: 3,
            }}
          />
          {position ? (
            <CircleMarker
              center={position}
              radius={9}
              pathOptions={{ color: "#0b5c7d", fillColor: "#0b5c7d", fillOpacity: 1 }}
            />
          ) : null}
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