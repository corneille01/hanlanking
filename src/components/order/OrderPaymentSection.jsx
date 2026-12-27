import { canPay } from "@/lib/payment-status";
import { PayOnlineButton } from "@/components/order/PayOnlineButton";
import PaymentSummary from "@/components/order/PaymentSummary";
import PaymentRefresh from "@/components/order/PaymentRefresh";
import ReconcilePaymentButton from "@/components/order/ReconcilePaymentButton";

export default function OrderPaymentSection({ order, code }) {
  const processing = order.payment_status === "en_cours";
  return <section className="card space-y-3 p-4">
    <h2 className="font-titre text-lg">Paiement</h2>
    <PaymentSummary order={order} professionalNotified={order.professional_notified} />
    <PaymentRefresh processing={processing} />
    {canPay(order) && order.viewer_role !== "pro" ? <PayOnlineButton orderId={order.id} code={code} provider={order.payment_provider} processing={processing} /> : null}
    {order.viewer_role === "admin" && order.payment_provider === "stripe" ? <ReconcilePaymentButton orderId={order.id} /> : null}
  </section>;
}