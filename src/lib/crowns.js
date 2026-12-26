/* Programme « Les Cochons Couronnés » : règles partagées entre l'affichage et le serveur. */

/**
 * 1 000 FCFA d'achats éligibles = 1 cochon couronné. Les fractions sont
 * conservées : 250 FCFA donnent 0,25 cochon. Aucun minimum d'achat.
 */
export const CROWNS_PER_XOF = 1000;

/** Plafond du portefeuille : au-delà, les achats ne créditent plus. */
export const CROWN_CAP = 1000;

/** Validité du solde, prolongée à chaque nouvelle commande réglée. */
export const CROWN_VALIDITY_MONTHS = 6;

/** Deux décimales, cohérentes entre le calcul, la base et l'affichage. */
export const CROWN_PRECISION = 2;

export const roundPoints = (value) => {
  const number = Number(value) || 0;
  return Math.round(number * 100) / 100;
};

/**
 * Montant éligible : les produits réellement payés. Les frais de livraison,
 * de service, les pourboires et frais annexes sont exclus.
 */
export const eligibleAmountXof = (order) => {
  if (!order) return 0;
  const products = Number(order.subtotal_xof);
  if (Number.isFinite(products) && products > 0) return products;
  const total = Number(order.total_xof) || 0;
  const delivery = Number(order.delivery_fee_xof) || 0;
  return Math.max(0, total - delivery);
};

export const crownsForOrder = (eligibleXof) =>
  roundPoints(Math.max(0, Number(eligibleXof) || 0) / CROWNS_PER_XOF);

/** Affichage français : 0,25 · 1,5 · 12. */
export const formatCochons = (value) =>
  roundPoints(value).toLocaleString("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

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