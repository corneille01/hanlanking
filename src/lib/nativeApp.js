import { useEffect, useState } from "react";

// Le drapeau d'URL est lu une seule fois, au chargement : il signale un
// lancement depuis l'application installée même si le pont natif arrive après.
let launchedFromStore = false;

if (typeof window !== "undefined") {
  try {
    launchedFromStore =
      new URLSearchParams(window.location.search).get("base44_native") === "1" ||
      window.sessionStorage.getItem("hanlan-native") === "1";
    if (launchedFromStore) window.sessionStorage.setItem("hanlan-native", "1");
  } catch {
    launchedFromStore = false;
  }
}

/**
 * Vrai dans l'application iOS/Android installée, faux dans un navigateur, y
 * compris sur téléphone. Sert uniquement à ajouter l'habillage natif.
 */
export function isNativeApp() {
  if (typeof window === "undefined") return false;
  return Boolean(window.base44App) || launchedFromStore;
}

/** Version React : faux au premier rendu, résolue après le montage. */
export function useIsNativeApp() {
  const [native, setNative] = useState(false);

  useEffect(() => {
    setNative(isNativeApp());
  }, []);

  return native;
}