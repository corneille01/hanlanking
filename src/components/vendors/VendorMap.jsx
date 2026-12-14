import { useState } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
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

export default function VendorMap({ vendor }) {
  const lat = Number(vendor.latitude);
  const lng = Number(vendor.longitude);
  const [position, setPosition] = useState(null);
  const [message, setMessage] = useState("");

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
          "Votre position n'a pas pu être obtenue. Ouvrez l'itinéraire pour saisir votre départ.",
        ),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const distance = position ? distanceKm(position, [lat, lng]) : null;
  const origin = position ? `${position[0]},${position[1]}` : "";
  const directions = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${origin};${lat},${lng}`;

  return (
    <div>
      <div className="h-[300px] w-full border border-[var(--filet)]">
        <MapContainer
          center={[lat, lng]}
          zoom={15}
          scrollWheelZoom={false}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <CircleMarker
            center={[lat, lng]}
            radius={10}
            pathOptions={{ color: "#6b1624", fillColor: "#6b1624", fillOpacity: 1 }}
          >
            <Popup>
              <strong>{vendor.name}</strong>
              <br />
              {vendor.quartier}
            </Popup>
          </CircleMarker>
          {position ? (
            <CircleMarker
              center={position}
              radius={8}
              pathOptions={{ color: "#0b5c7d", fillColor: "#0b5c7d", fillOpacity: 1 }}
            >
              <Popup>Votre position</Popup>
            </CircleMarker>
          ) : null}
        </MapContainer>
      </div>

      <div className="mt-[var(--s3)] flex flex-wrap items-center gap-[var(--s2)]">
        <button type="button" className="btn btn-outline text-[0.9rem]" onClick={locate}>
          <i className="fa-solid fa-location-crosshairs" aria-hidden="true" />
          Ma position
        </button>
        <a
          href={directions}
          target="_blank"
          rel="noreferrer"
          className="btn btn-primary text-[0.9rem]"
        >
          <i className="fa-solid fa-route" aria-hidden="true" />
          Ouvrir l'itinéraire
        </a>
        {distance !== null ? (
          <span className="text-[0.9rem] text-[var(--gris)]">
            Environ {distance < 1 ? `${Math.round(distance * 1000)} m` : `${distance.toFixed(1)} km`}{" "}
            de vous
          </span>
        ) : null}
      </div>
      {message ? <p className="aide mt-[var(--s2)]">{message}</p> : null}
      <p className="aide mt-[var(--s2)]">
        Carte libre OpenStreetMap, sans service payant. Les coordonnées sont déclarées par le
        professionnel et vérifiées lors de la validation du profil.
      </p>
    </div>
  );
}