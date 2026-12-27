import { stripeRequest, stripeEnvironment, STRIPE_APP_ID } from "@/lib/stripe-api.server";
import { paymentError, paymentItems } from "@/lib/payment-lock.server";

export async function readStripeSession(sessionId) {
  const [session, account] = await Promise.all([
    stripeRequest(`/checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=payment_intent.latest_charge`),
    stripeRequest("/account"),
  ]);
  return { session, account };
}

export async function verifyStripeSession(service, order, { session, account }) {
  const environment = session.livemode ? "live" : "test";
  const pi = session.payment_intent;
  const charge = pi?.latest_charge;
  if (session.mode !== "payment" || session.metadata?.base44_app_id !== STRIPE_APP_ID ||
      session.metadata?.order_id !== order.id || session.client_reference_id !== order.id ||
      Number(session.amount_total) !== Number(order.total_xof) || session.currency !== "xof" ||
      environment !== stripeEnvironment()) throw paymentError("Session Stripe, montant ou environnement incohérent.");
  let attempt = paymentItems(await service.entities.PaymentAttempt.filter({ provider: "stripe", provider_reference: session.id, order_id: order.id }, { limit: 1 }))[0];
  if (!attempt) {
    // Exact legacy correlation, never amount/name matching. Only the existing stored session/intent can be migrated.
    if (![session.id, pi?.id].filter(Boolean).includes(order.payment_reference) && order.stripe_session_id !== session.id) {
      throw paymentError("Cette session Stripe n'est pas rattachée à la commande.");
    }
    attempt = await service.entities.PaymentAttempt.create({
      order_id: order.id, provider: "stripe", provider_reference: session.id, payment_intent_id: pi?.id || "",
      expected_amount: Number(order.total_xof), currency: "xof", environment, merchant_account_id: account.id, state: "pending",
    });
  }
  if (attempt.merchant_account_id !== account.id || attempt.environment !== environment ||
      Number(attempt.expected_amount) !== Number(session.amount_total) || attempt.currency !== session.currency ||
      (session.metadata.attempt_id && session.metadata.attempt_id !== attempt.id)) throw paymentError("Compte marchand ou tentative Stripe incohérent.");
  if (pi && (Number(pi.amount) !== Number(attempt.expected_amount) || pi.currency !== "xof" ||
      pi.livemode !== session.livemode || (pi.metadata?.order_id && pi.metadata.order_id !== order.id) ||
      (pi.metadata?.base44_app_id && pi.metadata.base44_app_id !== STRIPE_APP_ID))) throw paymentError("PaymentIntent Stripe incohérent.");
  let state = session.status === "expired" ? "canceled" : "pending";
  if (pi?.status === "processing" || session.status === "complete") state = "processing";
  if (pi?.status === "requires_payment_method" && pi.last_payment_error) state = "failed";
  if (pi?.status === "canceled") state = "canceled";
  if (session.payment_status === "paid" && session.status === "complete" && pi?.status === "succeeded") {
    if (Number(pi.amount_received) !== Number(attempt.expected_amount) || !charge?.paid || !charge.captured ||
        charge.currency !== "xof" || Number(charge.amount) !== Number(attempt.expected_amount) || charge.payment_intent !== pi.id) {
      throw paymentError("Stripe n'a pas confirmé l'encaissement exact.");
    }
    state = charge.disputed ? "disputed" : charge.refunded ? "refunded" : Number(charge.amount_refunded) > 0 ? "partially_refunded" : "succeeded";
  }
  return {
    provider: "stripe", reference: pi?.id || session.id, session_id: session.id, payment_intent_id: pi?.id || "",
    state, amount: Number(session.amount_total), currency: session.currency, environment, attempt,
    refunded_amount: Number(charge?.amount_refunded || 0),
    paid_at: charge?.created ? new Date(charge.created * 1000).toISOString() : undefined,
  };
}