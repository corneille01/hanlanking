export const ORDER_STATUS = {
  en_attente: { label: "En attente du professionnel", color: "var(--gari)" },
  acceptee: { label: "Acceptée", color: "var(--lagune)" },
  en_preparation: { label: "En préparation", color: "var(--lagune)" },
  prete: { label: "Prête", color: "var(--piment)" },
  remise: { label: "Remise", color: "var(--piment)" },
  annulee: { label: "Annulée", color: "var(--erreur)" },
};

export const ORDER_FLOW = ["en_attente", "acceptee", "en_preparation", "prete", "remise"];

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
  const index = ORDER_FLOW.indexOf(status);
  if (index === -1 || index === ORDER_FLOW.length - 1) return null;
  return ORDER_FLOW[index + 1];
}