/* Programme « Roi cochon » : règles partagées entre l'affichage et le serveur. */

/**
 * 1 000 FCFA d'achats éligibles = 1 cochon, par tranche complète de 1 000 FCFA.
 * Les cochons sont des unités entières : aucune fraction n'est jamais créée,
 * ni en base, ni dans un calcul, ni à l'écran.
 */
export const CROWNS_PER_XOF = 1000;

/** Plafond du portefeuille : au-delà, les achats ne créditent plus. */
export const CROWN_CAP = 1000;

/** Validité d'un cochon gagné, à compter de son attribution. */
export const CROWN_VALIDITY_DAYS = 45;

/** Conservé pour l'administration (équivalent arrondi en mois). */
export const CROWN_VALIDITY_MONTHS = 2;

/** Tout point de fidélité est un entier : la règle est appliquée partout. */
export const roundPoints = (value) => Math.round(Number(value) || 0);

/** Réglages par défaut du programme, recopiés dans l'entité d'administration. */
export const DEFAULT_CROWN_SETTINGS = {
  key: "programme",
  is_active: true,
  validity_days: CROWN_VALIDITY_DAYS,
  validity_months: CROWN_VALIDITY_MONTHS,
  expiry_enabled: true,
  extend_on_order: false,
  per_xof: CROWNS_PER_XOF,
  cap: CROWN_CAP,
  cost_boisson: 5,
  cost_akassa: 8,
  cost_piron: 10,
  // Incitations : bonus de première commande, bonus de fréquence mensuelle et
  // journée bonus (multiplicateur appliqué aux cochons gagnés ce jour-là).
  bonus_first_order: 5,
  bonus_frequency_count: 5,
  bonus_frequency_points: 5,
  bonus_day: -1,
  bonus_multiplier: 2,
};

/**
 * Multiplicateur de la journée bonus : 1 quand aucune journée n'est choisie.
 * `date` est la date de référence du gain (paiement), jamais l'heure d'affichage.
 */
export const bonusDayMultiplier = (settings, date) => {
  const day = Number(settings?.bonus_day);
  const multiplier = Number(settings?.bonus_multiplier || 1);
  if (!Number.isInteger(day) || day < 0 || day > 6 || multiplier <= 1) return 1;
  const at = new Date(date || Date.now());
  if (Number.isNaN(at.getTime())) return 1;
  return at.getDay() === day ? multiplier : 1;
};

/** Rappels d'expiration, en jours avant l'échéance du lot. */
export const REMINDER_DAYS = [30, 15, 7, 3, 1];

/**
 * Montant éligible : les produits réellement payés. Les frais de livraison,
 * de service, les pourboires et frais annexes sont exclus.
 */
export const eligibleAmountXof = (order) => {
  if (!order) return 0;
  const products = Number(order.subtotal_xof);
  if (Number.isFinite(products) && products > 0) return Math.max(0, products - (Number(order.discount_xof) || 0));
  const total = Number(order.total_xof) || 0;
  const delivery = Number(order.delivery_fee_xof) || 0;
  return Math.max(0, total - delivery);
};

export const crownsForOrder = (eligibleXof, perXof = CROWNS_PER_XOF) =>
  Math.floor(
    Math.max(0, Number(eligibleXof) || 0) / (Number(perXof) > 0 ? Number(perXof) : CROWNS_PER_XOF),
  );
  
/** Affichage français, toujours entier : 0 · 3 · 12. */
export const formatCochons = (value) =>
  Math.round(Number(value) || 0).toLocaleString("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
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

/** Coûts par défaut, fixés par HANLAN et modifiables depuis l'administration. */
export const CROWN_COSTS = {
  boisson: DEFAULT_CROWN_SETTINGS.cost_boisson,
  akassa: DEFAULT_CROWN_SETTINGS.cost_akassa,
  piron: DEFAULT_CROWN_SETTINGS.cost_piron,
};

const fold = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/**
 * Nature d'un produit du catalogue, sans jamais forcer une catégorie :
 * l'akassa et le piron sont reconnus par leur nom, les boissons par leur
 * partie de carte. Un produit qui ne correspond pas reste hors programme.
 */
export const productCrownCategory = (product) => {
  if (!product) return null;
  const name = fold(product.name);
  if (name.includes("akassa")) return "akassa";
  if (name.includes("piron")) return "piron";
  if (product.menu_part === "boisson") return "boisson";
  return null;
};

/** Validité d'un code de retrait, à compter de la réclamation. */
export const CLAIM_VALIDITY_DAYS = 30;

export const claimExpiry = () =>
  new Date(Date.now() + CLAIM_VALIDITY_DAYS * 24 * 60 * 60 * 1000).toISOString();

export const claimIsExpired = (claim) =>
  claim?.status === "a_recuperer" &&
  Boolean(claim.expires_at) &&
  new Date(claim.expires_at).getTime() < Date.now();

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