/* Programme des Couronnes : règles partagées entre l'affichage et le serveur. */

/**
 * Une Couronne pour 1 000 FCFA réglés : seuil relevé pour que la fidélité
 * récompense les commandes réelles sans dévaluer la récompense.
 * Seul paramètre de gain, modifiable ici.
 */
export const CROWNS_PER_XOF = 1000;

export const crownsForOrder = (totalXof) =>
  Math.max(0, Math.floor((Number(totalXof) || 0) / CROWNS_PER_XOF));

export const CROWN_KIND = {
  acquisition: { label: "Gagnées", color: "var(--piment)" },
  utilisation: { label: "Utilisées", color: "var(--kpete)" },
  correction: { label: "Correction", color: "var(--gari)" },
  expiration: { label: "Expirées", color: "var(--erreur)" },
};