import { secrets } from "base44:runtime";

const STRIPE_REFUNDS = "https://api.stripe.com/v1/refunds";
const STRIPE_VERSION = "2025-10-29.clover";

/**
 * Rembourse chez Stripe une commande réglée par carte.
 * Une commande réglée hors ligne n'a rien à rembourser en ligne : elle est
 * simplement marquée remboursée par l'appelant.
 */
export async function refundPayment(order) {
  if (order.payment_provider !== "stripe" || !["regle", "partiellement_rembourse"].includes(order.payment_status)) {
    return { refunded: false, reason: "provider_refund_required" };
  }
  const reference = String(order.stripe_payment_intent_id || order.payment_reference || "");
  if (!reference.startsWith("pi_")) {
    return { refunded: false, reason: "no_payment_intent" };
  }
  const secretKey = secrets.get("STRIPE_SECRET_KEY");
  if (!secretKey) return { refunded: false, reason: "not_configured" };

  const params = new URLSearchParams();
  params.set("payment_intent", reference);
  params.set("amount", String(Math.max(0, Math.round(Number(order.total_xof) - Number(order.payment_refunded_amount || 0)))));
  params.set("metadata[order_id]", order.id);
  params.set("metadata[base44_app_id]", "6b1f47313396fd1eadc954e3");

  const response = await fetch(STRIPE_REFUNDS, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Stripe-Version": STRIPE_VERSION,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": `refund-${order.id}`,
    },
    body: params.toString(),
  });

  const result = await response.json().catch(() => null);
  if (!response.ok) {
    console.error("Stripe refund error", order.id, result?.error?.message);
    return { refunded: false, reason: "failed", message: result?.error?.message };
  }
  return { refunded: result.status === "succeeded", pending: result.status === "pending" || result.status === "requires_action", refundId: result.id };
}