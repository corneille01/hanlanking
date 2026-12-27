export const PAYMENT_STATUS = {
  a_regler: { state: "pending", label: "Paiement en attente", color: "var(--gari)" },
  en_cours: { state: "processing", label: "Paiement en cours de vérification", color: "var(--gari)" },
  regle: { state: "succeeded", label: "Paiement confirmé", color: "var(--piment)" },
  echoue: { state: "failed", label: "Paiement échoué", color: "var(--erreur)" },
  annule: { state: "canceled", label: "Paiement annulé", color: "var(--gris)" },
  rembourse: { state: "refunded", label: "Paiement remboursé", color: "var(--gris)" },
  partiellement_rembourse: { state: "partially_refunded", label: "Paiement partiellement remboursé", color: "var(--gari)" },
  conteste: { state: "disputed", label: "Paiement contesté", color: "var(--erreur)" },
};
export const FINANCIAL_STATUS = Object.fromEntries(Object.entries(PAYMENT_STATUS).map(([key, value]) => [value.state, key]));
export const canPay = (order) => ["a_regler", "en_cours", "echoue", "annule"].includes(order.payment_status) && !["annulee", "remboursee", "livree", "remise"].includes(order.status);
export const isPaymentConfirmed = (order) => ["regle", "partiellement_rembourse"].includes(order.payment_status);