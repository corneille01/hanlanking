/* Statuts de commande : étapes de paiement, de préparation et de livraison. */

export const ORDER_STATUS = {
  en_attente_paiement: { label: "En attente de paiement", color: "var(--gari)" },
  paiement_en_cours: { label: "En attente de paiement", color: "var(--gari)" },
  payee: { label: "Payée", color: "var(--piment)" },
  en_preparation: { label: "En préparation", color: "var(--lagune)" },
  prete: { label: "Prête", color: "var(--piment)" },
  livreur_recherche: { label: "Livreur recherché", color: "var(--lagune)" },
  livreur_attribue: { label: "Livreur attribué", color: "var(--lagune)" },
  en_recuperation: { label: "En cours de récupération", color: "var(--lagune)" },
  en_livraison: { label: "En livraison", color: "var(--lagune)" },
  livree: { label: "Livrée", color: "var(--piment)" },
  annulee: { label: "Annulée", color: "var(--erreur)" },
  remboursee: { label: "Remboursée", color: "var(--erreur)" },
  // Statuts historiques, conservés pour les commandes déjà enregistrées.
  en_attente: { label: "En attente du professionnel", color: "var(--gari)" },
  acceptee: { label: "Acceptée", color: "var(--lagune)" },
  remise: { label: "Remise", color: "var(--piment)" },
};

/** Chronologie affichée au client, du paiement à la livraison. */
export const ORDER_TIMELINE = [
  "en_attente_paiement",
  "payee",
  "acceptee",
  "en_preparation",
  "prete",
  "livreur_recherche",
  "livreur_attribue",
  "en_recuperation",
  "en_livraison",
  "livree",
];

const LEGACY = {
  en_attente: "en_attente_paiement",
  paiement_en_cours: "en_attente_paiement",
  remise: "livree",
};

export const timelineIndex = (status) => {
  const normalized = LEGACY[status] || status;
  const index = ORDER_TIMELINE.indexOf(normalized);
  return index === -1 ? 0 : index;
};

export const isClosedStatus = (status) => status === "annulee" || status === "remboursee";

/** Enchaînement opérationnel piloté par le professionnel. */
export const ORDER_FLOW = ["payee", "acceptee", "en_preparation", "prete", "remise"];

export const REPORT_STATUS = {
  nouveau: { label: "Nouveau", color: "var(--gari)" },
  en_cours: { label: "En cours", color: "var(--lagune)" },
  traite: { label: "Traité", color: "var(--piment)" },
};

export const REPORT_CATEGORY = {
  donnee_erronee: "Donnée erronée",
  etablissement_ferme: "Établissement fermé",
  contenu_inapproprie: "Contenu inapproprié",
  usurpation: "Usurpation",
  autre: "Autre",
};

export const VENDOR_STATUS = {
  brouillon: { label: "Brouillon", color: "var(--gris)" },
  en_attente: { label: "À examiner", color: "var(--gari)" },
  publie: { label: "Publié", color: "var(--piment)" },
  suspendu: { label: "Suspendu", color: "var(--erreur)" },
};

export function nextStatus(status) {
  const index = ORDER_FLOW.indexOf(status === "en_attente" ? "payee" : status);
  if (index === -1 || index === ORDER_FLOW.length - 1) return null;
  return ORDER_FLOW[index + 1];
}