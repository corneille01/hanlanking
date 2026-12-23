import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "hanlan-favoris-v1";
const FavoritesContext = createContext(null);

/** Favoris conservés sur l'appareil : aucune donnée personnelle envoyée au serveur. */
export function FavoritesProvider({ children }) {
  const [ids, setIds] = useState([]);
  const hydrated = useRef(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setIds(parsed.filter((id) => typeof id === "string").slice(0, 60));
        }
      }
    } catch {
      /* stockage illisible : la liste repart vide */
    } finally {
      hydrated.current = true;
    }
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch {
      /* stockage indisponible : les favoris restent en mémoire */
    }
  }, [ids]);

  const value = useMemo(
    () => ({
      ids,
      count: ids.length,
      has: (id) => Boolean(id) && ids.includes(id),
      toggle: (id) => {
        if (!id) return;
        setIds((current) =>
          current.includes(id) ? current.filter((item) => item !== id) : [id, ...current].slice(0, 60),
        );
      },
      clear: () => setIds([]),
    }),
    [ids],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

// Repli neutre : un composant isolé (aperçu, page hors du site public) ne casse
// jamais le rendu faute de fournisseur.
const NO_FAVORITES = {
  ids: [],
  count: 0,
  has: () => false,
  toggle: () => {},
  clear: () => {},
};

export function useFavorites() {
  return useContext(FavoritesContext) ?? NO_FAVORITES;
}