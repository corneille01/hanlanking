import { useEffect, useState } from "react";
import { TileLayer, useMap } from "react-leaflet";

const TILE_SOURCES = [
  { url: "https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png", attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>' },
  { url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' },
];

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

/** Fond indépendant du serveur OSM, avec un seul basculement de secours. */
export function MapTiles() {
  const [source, setSource] = useState(0);
  const [generation, setGeneration] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const retry = () => {
    setLoaded(false);
    setFailed(false);
    setSource(0);
    setGeneration((value) => value + 1);
  };
  return (
    <>
      <TileLayer
        key={`${source}-${generation}`}
        {...TILE_SOURCES[source]}
        maxZoom={19}
        keepBuffer={2}
        referrerPolicy="strict-origin-when-cross-origin"
        eventHandlers={{
          tileload: () => setLoaded(true),
          tileerror: () => {
            if (source === 0) { setLoaded(false); setSource(1); }
            else setFailed(true);
          },
        }}
      />
      {failed || !loaded ? (
        <div role="status" className="absolute bottom-[var(--s5)] left-[var(--s2)] right-[var(--s2)] z-[1000] border border-filet bg-surface p-[var(--s2)] text-center text-[0.8rem] text-charbon">
          {failed ? <>Fond de carte indisponible. <button type="button" className="lien px-[var(--s2)]" onClick={retry}>Réessayer</button></> : "Chargement du fond de carte…"}
        </div>
      ) : null}
    </>
  );
}