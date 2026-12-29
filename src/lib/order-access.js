const KEY = "hanlan-order-access";

export function readOrderAccess() {
  try {
    return JSON.parse(window.localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
}

/** Mémorise sur ce téléphone les commandes ouvertes avec leur code, pour le retrait sans compte. */
export function rememberOrderAccess(pathname, search) {
  const id = pathname.match(/^\/(?:commandes|paiement)\/([^/]+)$/)?.[1];
  const code = new URLSearchParams(search).get("code");
  if (!id || !code) return;
  try {
    const others = readOrderAccess().filter((entry) => entry.id !== id);
    window.localStorage.setItem(KEY, JSON.stringify([{ id, code }, ...others].slice(0, 20)));
  } catch {
    // Stockage indisponible : le retrait demandera une connexion.
  }
}
