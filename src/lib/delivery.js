/* Statuts et calculs de livraison, partagés entre le navigateur et le serveur. */

export const DELIVERY_STATUS = {
  non_demande: { label: "Aucun livreur demandé", color: "var(--gris)" },
  a_rechercher: { label: "Livreur à chercher", color: "var(--gari)" },
  recherche_en_cours: { label: "Recherche du livreur", color: "var(--gari)" },
  attribue: { label: "Livreur attribué", color: "var(--lagune)" },
  en_recuperation: { label: "En récupération", color: "var(--lagune)" },
  en_livraison: { label: "En livraison", color: "var(--lagune)" },
  livree: { label: "Livrée", color: "var(--piment)" },
  annulee: { label: "Annulée", color: "var(--erreur)" },
  echouee: { label: "Échouée", color: "var(--erreur)" },
};

/**
 * Répartition d'un tarif de livraison. Aucun montant n'est deviné : le tarif
 * partenaire vient du partenaire ou d'une saisie, le prix client en découle.
 */
export function splitDelivery({ clientFee = 0, partnerFee = 0 }) {
  const client = Math.max(0, Math.round(Number(clientFee) || 0));
  const partner = Math.max(0, Math.round(Number(partnerFee) || 0));
  return {
    client,
    partner,
    commission: Math.max(0, client - partner),
    partnerDue: partner,
  };
}

/** Prix client proposé à partir du tarif partenaire et de la commission. */
export function clientFeeFor(partnerFee, commissionPercent = 0) {
  const base = Math.max(0, Math.round(Number(partnerFee) || 0));
  const percent = Math.min(50, Math.max(0, Number(commissionPercent) || 0));
  return Math.round(base * (1 + percent / 100));
}

/** Moment où la recherche du livreur doit démarrer (10 min avant la fin de préparation). */
export function courierSearchMoment(paidAt, prepMinutes) {
  if (!paidAt) return "";
  const prep = Math.max(0, Number(prepMinutes) || 0);
  const lead = Math.min(10, Math.round(prep / 2));
  const start = new Date(paidAt).getTime();
  if (Number.isNaN(start)) return "";
  return new Date(start + Math.max(0, prep - lead) * 60000).toISOString();
}