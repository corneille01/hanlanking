/* Programme « Les Cochons Couronnés » : règles partagées entre l'affichage et le serveur. */

/**
 * Un cochon pour 1 000 FCFA réglés. Seul paramètre de gain, modifiable ici.
 */
export const CROWNS_PER_XOF = 1000;

/** Plafond du portefeuille, comme la limite de couronnes des programmes d'enseigne. */
export const CROWN_CAP = 1000;

/** Validité du solde, prolongée à chaque nouvelle commande réglée. */
export const CROWN_VALIDITY_MONTHS = 6;

/** Les trois seules catégories de récompenses du programme. */
export const CROWN_CATEGORIES = {
  boisson: {
    label: "Boissons locales",
    short: "Boisson locale",
    icon: "fa-bottle-water",
  },
  akassa: {
    label: "Portions d'akassa",
    short: "Portion d'akassa",
    icon: "fa-bowl-rice",
  },
  piron: {
    label: "Boules de piron",
    short: "Boule de piron",
    icon: "fa-circle-dot",
  },
};

/** Coût en cochons, fixé par la plateforme et non par le professionnel. */
export const CROWN_COSTS = {
  boisson: 25,
  akassa: 15,
  piron: 10,
};

export const crownsForOrder = (totalXof) =>
  Math.max(0, Math.floor((Number(totalXof) || 0) / CROWNS_PER_XOF));

/** Échéance du solde : six mois après la dernière commande créditée. */
export const crownsExpiry = (date) => {
  if (!date) return "";
  const expires = new Date(date);
  if (Number.isNaN(expires.getTime())) return "";
  expires.setMonth(expires.getMonth() + CROWN_VALIDITY_MONTHS);
  return expires.toISOString();
};

export const crownsExpired = (expiresAt) =>
  Boolean(expiresAt) && new Date(expiresAt).getTime() < Date.now();

/** Code de retrait à 6 chiffres, tiré du générateur cryptographique. */
export const newClaimCode = () => {
  const value = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
  return String(value).padStart(6, "0");
};

export const CROWN_KIND = {
  acquisition: { label: "Gagnés", color: "var(--piment)" },
  utilisation: { label: "Utilisés", color: "var(--kpete)" },
  correction: { label: "Correction", color: "var(--gari)" },
  expiration: { label: "Expirés", color: "var(--erreur)" },
};