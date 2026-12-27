export const PAYMENT_MESSAGES = {
  pending: "En attente de votre paiement.",
  processing: "Votre paiement est en cours de traitement par le prestataire.",
  verifying: "Nous vérifions la confirmation de votre paiement.",
  succeeded: "Paiement confirmé. Votre commande est transmise au professionnel.",
  succeeded_unassigned: "Paiement confirmé. Nous finalisons la transmission au professionnel.",
  failed: "Le paiement n'a pas abouti. Aucun paiement confirmé n'a été enregistré pour cette commande.",
  canceled: "Le paiement a été annulé.",
  refund_pending: "Votre remboursement est en cours de traitement.",
  refunded: "Votre remboursement a été confirmé.",
  partially_refunded: "Votre remboursement partiel a été confirmé.",
  disputed: "Ce paiement fait l'objet d'une contestation bancaire. Contactez HANLAN depuis la page Contact pour toute question.",
};

/** Message unique par état financier, jamais celui d'un autre prestataire. */
export function paymentMessage(order, professionalNotified = false) {
  switch (order.payment_status) {
    case "a_regler":
      return PAYMENT_MESSAGES.pending;
    case "en_cours":
      return order.payment_verified_at ? PAYMENT_MESSAGES.verifying : PAYMENT_MESSAGES.processing;
    case "regle":
      return professionalNotified ? PAYMENT_MESSAGES.succeeded : PAYMENT_MESSAGES.succeeded_unassigned;
    case "echoue":
      return PAYMENT_MESSAGES.failed;
    case "annule":
      return PAYMENT_MESSAGES.canceled;
    case "rembourse":
      return PAYMENT_MESSAGES.refunded;
    case "partiellement_rembourse":
      return PAYMENT_MESSAGES.partially_refunded;
    case "conteste":
      return PAYMENT_MESSAGES.disputed;
    default:
      return PAYMENT_MESSAGES.pending;
  }
}

export const REFUND_PENDING_MESSAGE = PAYMENT_MESSAGES.refund_pending;