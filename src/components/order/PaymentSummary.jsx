import { PAYMENT_STATUS } from "@/lib/payment-status";
import { paymentMessage, REFUND_PENDING_MESSAGE } from "@/lib/payment-messages";
import { StatusBadge } from "@/components/StatusBadge";
import { formatXof } from "@/lib/format";

export default function PaymentSummary({ order, professionalNotified = false }) {
  const status = PAYMENT_STATUS[order.payment_status] || PAYMENT_STATUS.a_regler;
  const provider =
    order.payment_provider === "stripe"
      ? "Stripe"
      : order.payment_provider === "kkiapay"
        ? "Kkiapay"
        : "Non sélectionné";
  const refundPending =
    ["annulee", "remboursee"].includes(order.status) && order.payment_status === "regle";
  return (
    <div className="space-y-2 text-sm">
      <StatusBadge label={status.label} color={status.color} />
      <p>{paymentMessage(order, professionalNotified)}</p>
      {refundPending ? <p>{REFUND_PENDING_MESSAGE}</p> : null}
      <p className="aide">
        Prestataire : {provider}
        {order.payment_environment === "test" ? " - Essai, aucun encaissement réel" : ""}.
      </p>
      {order.payment_refunded_amount > 0 ? (
        <p>Montant remboursé : {formatXof(order.payment_refunded_amount)}</p>
      ) : null}
      {order.payment_issue ? (
        <p role="alert" className="text-erreur">
          {order.payment_issue}
        </p>
      ) : null}
    </div>
  );
}