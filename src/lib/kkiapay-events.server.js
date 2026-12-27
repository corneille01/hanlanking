import { verifyKkiapayTransaction, isKkiapayReady } from "@/lib/kkiapay.server";
import { withPaymentLock, paymentError, paymentItems } from "@/lib/payment-lock.server";
import { paymentAudit } from "@/lib/payment-audit.server";
import { applyVerifiedPayment } from "@/lib/payment.server";

export async function handleKkiapayEvent(service, payload) {
  if (!["transaction.success", "transaction.failed"].includes(payload.event)) return { ignored: true };
  if (!isKkiapayReady()) throw paymentError("Configuration de production Kkiapay incomplète.", 503);
  if (typeof payload.transactionId !== "string" || payload.transactionId.length > 80) throw paymentError("Transaction Kkiapay invalide.", 400);
  let stateData = payload.stateData;
  if (typeof stateData === "string") {
    try { stateData = JSON.parse(stateData); } catch { throw paymentError("Référence de tentative Kkiapay absente."); }
  }
  if (!stateData?.attempt_id || !stateData?.order_id || !stateData?.token) throw paymentError("Référence de tentative Kkiapay absente.");
  return withPaymentLock(service, stateData.order_id, (order) => paymentAudit(service, {
    provider: "kkiapay", event_id: `${payload.event}:${payload.transactionId}`, event_type: payload.event,
    order_id: order.id, object_id: payload.transactionId, environment: "live", source: "signed_webhook",
    provider_created_at: payload.performedAt || "",
  }, async () => {
    const attempt = await service.entities.PaymentAttempt.get(stateData.attempt_id);
    if (attempt.order_id !== order.id || attempt.provider !== "kkiapay" || attempt.environment !== "live" ||
        attempt.correlation_token !== stateData.token || (attempt.provider_reference && attempt.provider_reference !== payload.transactionId)) {
      throw paymentError("Cette transaction Kkiapay ne correspond pas à la tentative.");
    }
    const transaction = await verifyKkiapayTransaction(payload.transactionId);
    if (Number(transaction.amount) !== Number(attempt.expected_amount) || Number(payload.amount) !== Number(attempt.expected_amount) ||
        (transaction.currency && String(transaction.currency).toLowerCase() !== "xof") ||
        (transaction.partnerId && payload.partnerId && transaction.partnerId !== payload.partnerId) ||
        transaction.sandbox === true || transaction.isSandbox === true) throw paymentError("Montant, compte ou environnement Kkiapay incohérent.");
    const used = paymentItems(await service.entities.PaymentAttempt.filter({ provider: "kkiapay", provider_reference: payload.transactionId }, { limit: 2 }));
    if (used.some((item) => item.id !== attempt.id)) throw paymentError("Transaction Kkiapay déjà associée à une autre commande.");
    const actual = String(transaction.status).toUpperCase();
    const state = actual === "SUCCESS" ? "succeeded" : ["FAILED", "FAILURE", "INSUFFICIENT_FUND", "INVALID_ACCOUNT", "TRANSACTION_NOT_ALLOWED", "PROCESSING_ERROR"].includes(actual) ? "failed" : actual === "CANCELED" || actual === "CANCELLED" ? "canceled" : "processing";
    if (payload.isPaymentSucces !== (state === "succeeded") && state !== "processing") throw paymentError("Notification Kkiapay contradictoire.");
    return applyVerifiedPayment(service, order, {
      provider: "kkiapay", reference: payload.transactionId, state, amount: Number(transaction.amount), currency: "xof",
      environment: "live", attempt, paid_at: transaction.performed_at || payload.performedAt,
    });
  }));
}