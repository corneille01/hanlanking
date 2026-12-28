import { useEffect, useState } from "react";
import { TileLayer, useMap } from "react-leaflet";

const TILE_URL = "/api/public-routes/map-tiles/{z}/{x}/{y}";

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

/** Fond sans clé API ; aucune boucle de rechargement ni URL anti-cache. */
export function MapTiles() {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  return (
    <>
      <TileLayer key={attempt} url={TILE_URL} maxZoom={19} keepBuffer={2}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        referrerPolicy="strict-origin-when-cross-origin" updateWhenIdle
        eventHandlers={{ tileerror: () => setFailed(true) }} />
      {failed ? (
        <div className="absolute bottom-[24px] left-[var(--s2)] z-[1000] max-w-[calc(100%-1rem)] border border-filet bg-surface p-2 text-sm" role="status">
          <span>Le fond de carte n'a pas pu être chargé.</span>
          <button type="button" className="btn btn-primary ml-2 text-sm" onClick={() => { setFailed(false); setAttempt((value) => value + 1); }}>
            Réessayer
          </button>
        </div>
      ) : null}
    </>
  );
}