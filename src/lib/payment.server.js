import { afterPaymentConfirmed, afterOrderStatusChange } from "@/lib/order-events.server";
import { recordVendorPayout } from "@/lib/payout.server";
import { FINANCIAL_STATUS } from "@/lib/payment-status";
import { paymentError } from "@/lib/payment-lock.server";

import { confirmPaymentStock, releasePaymentStock } from "@/lib/payment-stock.server";

// Called only while holding the order's payment lock, with provider-verified data.
export async function applyVerifiedPayment(service, order, verified) {
  const { provider, reference, state, amount, currency, attempt } = verified;
  if (!FINANCIAL_STATUS[state] || amount !== Number(order.total_xof) || currency !== "xof" ||
      amount !== Number(attempt.expected_amount) || currency !== attempt.currency ||
      attempt.order_id !== order.id || attempt.provider !== provider ||
      attempt.environment !== verified.environment) {
    throw paymentError("Le paiement ne correspond pas à cette commande.");
  }
  await service.entities.PaymentAttempt.update(attempt.id, {
    state, provider_reference: verified.session_id || reference,
    payment_intent_id: verified.payment_intent_id || "", refunded_amount: verified.refunded_amount || 0,
    verified_at: new Date().toISOString(),
  });
  if (verified.environment !== "live") {
    await service.entities.Order.update(order.id, { payment_status: "a_regler", payment_environment: "test", payment_verified_at: new Date().toISOString() });
    return { ignored: true };
  }
  const financiallySettled = ["regle", "rembourse", "partiellement_rembourse", "conteste"].includes(order.payment_status);
  if (["pending", "processing", "failed", "canceled"].includes(state)) {
    if (financiallySettled || (order.payment_attempt_id && order.payment_attempt_id !== attempt.id)) return { ignored: true };
    if (["failed", "canceled"].includes(state)) await releasePaymentStock(service, order);
    return { order: await service.entities.Order.update(order.id, {
      payment_status: FINANCIAL_STATUS[state], payment_verified_at: new Date().toISOString(),
      ...(["failed", "canceled"].includes(state) ? { stock_hold_until: "" } : {}),
    }) };
  }
  if (financiallySettled && order.payment_reference !== reference && order.stripe_payment_intent_id !== reference) {
    await service.entities.Order.update(order.id, { payment_issue: "Second encaissement distinct détecté. Remboursement à examiner, sans seconde transmission." });
    throw paymentError("Une autre transaction a déjà réglé cette commande.");
  }
  const canceled = ["annulee", "remboursee"].includes(order.status);
  const paid = await service.entities.Order.update(order.id, {
    payment_status: FINANCIAL_STATUS[state], payment_method: "en_ligne", payment_provider: provider,
    payment_reference: reference, payment_attempt_id: attempt.id,
    ...(verified.session_id ? { stripe_session_id: verified.session_id, stripe_payment_intent_id: verified.payment_intent_id } : {}),
    payment_expected_amount: amount, payment_currency: currency, payment_environment: verified.environment,
    payment_refunded_amount: verified.refunded_amount || 0, payment_verified_at: new Date().toISOString(),
    paid_at: order.paid_at || verified.paid_at || new Date().toISOString(),
    ...(state === "succeeded" && !canceled && ["en_attente", "en_attente_paiement", "paiement_en_cours"].includes(order.status) ? { status: "payee" } : {}),
    ...(state === "refunded" ? { refunded_at: new Date().toISOString() } : {}),
    ...(canceled && state === "succeeded" ? { payment_issue: "Paiement reçu après annulation. Ne pas préparer, remboursement à traiter." } : {}),
  });
  if (state === "succeeded" && !canceled && !paid.payment_effects_done) {
    try { await confirmPaymentStock(service, paid); }
    catch (error) {
      await service.entities.Order.update(paid.id, { payment_issue: "Paiement encaissé. Le stock doit être régularisé avant la préparation." });
      throw error;
    }
    await recordVendorPayout(service, paid);
    await afterPaymentConfirmed(service, paid);
    await service.entities.Order.update(paid.id, { payment_effects_done: true, stock_holds: [], stock_hold_until: "" });
    const { notifyPaymentConfirmed } = await import("@/lib/payment-notify.server");
    await notifyPaymentConfirmed(service, paid);
  }
  if (["refunded", "partially_refunded", "disputed"].includes(state)) {
    await service.entities.Payout.updateMany({ order_id: order.id, status: { $ne: "envoye" } }, {
      $set: { amount_xof: Math.max(0, amount - Number(verified.refunded_amount || 0) - Number(order.delivery_commission_xof || 0)), status: "echoue", note: "Reversement suspendu : " + state },
    });
    if (state === "refunded") await afterOrderStatusChange(service, paid, "remboursee");
  }
  return { order: await service.entities.Order.get(order.id) };
}