import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, Marker, useMap, useMapEvents } from "react-leaflet";
import { MapSizing, MapTiles } from "@/components/vendors/MapSupport";
import { PORTO_NOVO } from "@/lib/geo-bounds";
import "leaflet/dist/leaflet.css";

const pin = L.divIcon({
  className: "hanlan-pin",
  html: `<svg xmlns="http://www.w3.org/2000/svg" width="34" height="46" viewBox="0 0 24 32" aria-hidden="true"><path d="M12 0C5.37 0 0 5.37 0 12c0 8.5 12 20 12 20s12-11.5 12-20C24 5.37 18.63 0 12 0z" fill="#d21f1f" stroke="#ffffff" stroke-width="1.6"/><circle cx="12" cy="12" r="4.5" fill="#ffffff"/></svg>`,
  iconSize: [34, 46],
  iconAnchor: [17, 46],
});

function Pointer({ point, onPick }) {
  const map = useMap();
  useMapEvents({ click: (event) => onPick([event.latlng.lat, event.latlng.lng]) });
  useEffect(() => {
    if (point) map.setView(point, Math.max(map.getZoom(), 16));
  }, [map, point]);
  return point ? <Marker position={point} icon={pin} /> : null;
}

/** Carte sur laquelle on désigne un emplacement. */
export default function PickerMap({ point, onPick }) {
  return (
    <MapContainer center={point || PORTO_NOVO} zoom={point ? 16 : 12} style={{ height: "100%", width: "100%" }}>
      <MapTiles />
      <MapSizing />
      <Pointer point={point} onPick={onPick} />
    </MapContainer>
  );
}
