import { stripeRequest, STRIPE_APP_ID, stripeEnvironment } from "@/lib/stripe-api.server";
import { readStripeSession, verifyStripeSession } from "@/lib/stripe-verification.server";
import { applyVerifiedPayment } from "@/lib/payment.server";
import { withPaymentLock, paymentError } from "@/lib/payment-lock.server";
import { paymentAudit } from "@/lib/payment-audit.server";

const TYPES = new Set(["checkout.session.completed", "checkout.session.async_payment_succeeded", "checkout.session.async_payment_failed", "checkout.session.expired", "payment_intent.succeeded", "payment_intent.payment_failed", "payment_intent.processing", "payment_intent.canceled", "charge.refunded", "charge.dispute.created"]);

async function sessionForEvent(event) {
  const object = event.data.object;
  if (object.object === "checkout.session") return object.id;
  let intentId = object.object === "payment_intent" ? object.id : object.payment_intent;
  if (!intentId && object.charge) intentId = (await stripeRequest(`/charges/${encodeURIComponent(object.charge)}`)).payment_intent;
  if (!intentId) return null;
  const page = await stripeRequest(`/checkout/sessions?payment_intent=${encodeURIComponent(intentId)}&limit=2`);
  if (page.data.length !== 1) return null;
  return page.data[0].id;
}

export async function handleStripeEvent(service, event) {
  if (!TYPES.has(event.type) || event.data?.object?.metadata?.base44_test_checkout === "true") return { ignored: true };
  if (Boolean(event.livemode) !== (stripeEnvironment() === "live")) return { ignored: true };
  const sessionId = await sessionForEvent(event);
  if (!sessionId) return { ignored: true };
  const objects = await readStripeSession(sessionId);
  if (objects.session.metadata?.base44_app_id !== STRIPE_APP_ID || objects.session.metadata?.base44_test_checkout === "true") return { ignored: true };
  if (event.account && event.account !== objects.account.id) throw paymentError("Mauvais compte Stripe.");
  const orderId = objects.session.metadata.order_id;
  if (!orderId) throw paymentError("Métadonnée de commande absente.");
  return withPaymentLock(service, orderId, (order) => paymentAudit(service, {
    provider: "stripe", event_id: event.id, event_type: event.type, order_id: order.id,
    object_id: event.data.object.id, environment: event.livemode ? "live" : "test", source: "signed_webhook",
    provider_created_at: new Date(event.created * 1000).toISOString(),
  }, async () => {
    // Re-read inside the lock: old events must never overwrite a later refund or dispute.
    const verified = await verifyStripeSession(service, order, await readStripeSession(sessionId));
    return applyVerifiedPayment(service, order, verified);
  }));
}

export async function reconcileStripeOrder(service, orderId) {
  const order = await service.entities.Order.get(orderId);
  let sessionId = order.stripe_session_id || (String(order.payment_reference).startsWith("cs_") ? order.payment_reference : "");
  if (!sessionId && String(order.payment_reference).startsWith("pi_")) {
    const page = await stripeRequest(`/checkout/sessions?payment_intent=${encodeURIComponent(order.payment_reference)}&limit=2`);
    if (page.data.length === 1) sessionId = page.data[0].id;
  }
  if (!sessionId || order.payment_provider !== "stripe") throw paymentError("Aucune session Stripe rattachée à cette commande.");
  return withPaymentLock(service, order.id, async (fresh) => {
    const verified = await verifyStripeSession(service, fresh, await readStripeSession(sessionId));
    return paymentAudit(service, {
      provider: "stripe", event_id: `reconcile:${sessionId}:${verified.state}:${verified.refunded_amount}`,
      event_type: "server.reconciliation", order_id: order.id, object_id: sessionId,
      environment: verified.environment, source: "authenticated_stripe_api",
    }, () => applyVerifiedPayment(service, fresh, verified));
  });
}