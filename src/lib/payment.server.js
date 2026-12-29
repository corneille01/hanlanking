import { vendorShare } from "@/lib/commission";
import { afterPaymentConfirmed, afterOrderStatusChange } from "@/lib/order-events.server";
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
  if (verified.environment !== "live") return applyTestPayment(service, order, verified);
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
    await afterPaymentConfirmed(service, paid);
    await service.entities.Order.update(paid.id, { payment_effects_done: true, stock_holds: [], stock_hold_until: "" });
    const { notifyPaymentConfirmed } = await import("@/lib/payment-notify.server");
    await notifyPaymentConfirmed(service, paid);
  }
  if (["refunded", "partially_refunded", "disputed"].includes(state)) {
    if (state === "refunded") {
      await service.entities.DeliveryPayout.updateMany({ order_id: order.id, status: "a_reverser" }, { $set: { status: "annule" } });
    }
    await recordOverpayment(service, order, vendorShare(order, verified.refunded_amount).due);
    await service.entities.Payout.updateMany({ order_id: order.id, status: { $ne: "envoye" }, amount_xof: { $gte: 0 } }, {
      $set: { amount_xof: vendorShare(order, verified.refunded_amount).due,
      commission_xof: vendorShare(order, verified.refunded_amount).commission, status: "echoue", note: "Reversement suspendu : " + state },
    });
    if (state === "refunded") await afterOrderStatusChange(service, paid, "remboursee");
  }
  return { order: await service.entities.Order.get(order.id) };
}

/**
 * Paiement d'essai : la commande suit le parcours client, sans effet financier
 * (ni reversement, ni cochons, ni consommation de stock, ni alerte au professionnel).
 */
async function applyTestPayment(service, order, verified) {
  const { provider, reference, state, attempt } = verified;
  // Un essai ne modifie jamais une commande réglée en réel.
  if (order.payment_environment === "live" && order.paid_at) return { ignored: true };
  const settled = ["regle", "rembourse", "partiellement_rembourse", "conteste"].includes(order.payment_status);
  if (["pending", "processing", "failed", "canceled"].includes(state) && settled) return { ignored: true };

  const canceled = ["annulee", "remboursee"].includes(order.status);
  const succeeded = state === "succeeded";
  const updated = await service.entities.Order.update(order.id, {
    payment_status: FINANCIAL_STATUS[state], payment_environment: "test",
    payment_method: "en_ligne", payment_provider: provider,
    payment_reference: reference, payment_attempt_id: attempt.id,
    ...(verified.session_id ? { stripe_session_id: verified.session_id, stripe_payment_intent_id: verified.payment_intent_id } : {}),
    payment_refunded_amount: verified.refunded_amount || 0,
    payment_verified_at: new Date().toISOString(),
    ...(succeeded ? { paid_at: order.paid_at || verified.paid_at || new Date().toISOString() } : {}),
    ...(succeeded && !canceled && ["en_attente", "en_attente_paiement", "paiement_en_cours"].includes(order.status) ? { status: "payee" } : {}),
  });

  if (succeeded && !canceled && !updated.payment_effects_done) {
    await releasePaymentStock(service, updated);
    const { notify } = await import("@/lib/notify.server");
    await notify(service, {
      user_id: updated.customer_user_id,
      user_email: updated.customer_email,
      kind: "paiement",
      title: "[TEST] Paiement confirmé",
      body: `Commande ${updated.reference} : essai réussi, aucun argent n'a été débité.`,
      action_url: `/commandes/${updated.id}?code=${encodeURIComponent(updated.access_code || "")}`,
      dedupe_key: `paid-test-${updated.id}`,
    });
    await service.entities.Order.update(updated.id, { payment_effects_done: true });
  }
  return { order: await service.entities.Order.get(order.id) };
}

/** Remboursement après versement : le trop-perçu est déduit des prochains reversements. */
async function recordOverpayment(service, order, stillDue) {
  const page = await service.entities.Payout.filter({ order_id: order.id }, { limit: 20 });
  const rows = Array.isArray(page) ? page : (page?.items ?? []);
  const sent = rows.find((row) => row.status === "envoye" && row.amount_xof > 0);
  if (!sent) return;
  const settled = rows
    .filter((row) => row.status === "envoye" || row.amount_xof < 0)
    .reduce((sum, row) => sum + Number(row.amount_xof || 0), 0);
  const excess = Math.round(settled - stillDue);
  if (excess <= 0) return;
  const { id, created_date, updated_date, ...copy } = sent;
  await service.entities.Payout.create({
    ...copy, amount_xof: -excess, commission_xof: 0, status: "a_reverser",
    note: `Trop-perçu à déduire (commande ${order.reference} remboursée)`,
  });
}
