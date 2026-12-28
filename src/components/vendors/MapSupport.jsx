import { useEffect, useState } from "react";
import { TileLayer, useMap } from "react-leaflet";

const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const MAX_RETRIES = 3;

/**
 * Redimensionnement : les tuiles disparaissent quand la carte est calculée
 * avant que son conteneur ait une taille réelle (page qui vient de s'afficher,
 * retour d'onglet, rotation du téléphone). La taille est donc recalculée
 * plusieurs fois, puis à chaque changement du conteneur et de l'affichage.
 */
export function MapSizing() {
  const map = useMap();

  useEffect(() => {
    const invalidate = () => map.invalidateSize({ animate: false });
    invalidate();
    const timers = [120, 400, 900, 1600].map((delay) => setTimeout(invalidate, delay));

    const observer = new ResizeObserver(invalidate);
    const host = map.getContainer()?.parentElement;
    if (host) observer.observe(host);

    const onVisible = () => {
      if (document.visibilityState === "visible") invalidate();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("resize", invalidate);
    map.whenReady(invalidate);

    return () => {
      timers.forEach(clearTimeout);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("resize", invalidate);
    };
  }, [map]);

  return null;
}

/**
 * Fond de carte : si le serveur de tuiles ne répond pas (réseau instable,
 * requête limitée), la couche est rechargée au lieu de laisser des carrés
 * gris, avec un nombre d'essais borné.
 */
export function MapTiles() {
  const [attempt, setAttempt] = useState(0);

  const retry = () => {
    if (attempt >= MAX_RETRIES) return;
    setTimeout(() => setAttempt((value) => value + 1), 900 * (attempt + 1));
  };

  return (
    <TileLayer
      key={attempt}
      url={attempt ? `${TILE_URL}?r=${attempt}` : TILE_URL}
      attribution="&copy; OpenStreetMap"
      maxZoom={19}
      keepBuffer={4}
      updateWhenIdle={false}
      eventHandlers={{ tileerror: retry }}
    />
  );
}