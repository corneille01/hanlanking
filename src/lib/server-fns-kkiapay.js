import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const accessSchema = z.object({ order_id: z.string().min(1).max(80), code: z.string().max(80).optional() });

export const getKkiapayPayment = createServerFn({ method: "POST" }).validator(accessSchema).handler(async ({ data, context }) => {
  const { isKkiapayReady } = await import("@/lib/kkiapay.server");
  const { openPaymentOrder } = await import("@/lib/payment-access.server");
  const { canPay } = await import("@/lib/payment-status");
  const { order } = await openPaymentOrder(context, data);
  return { enabled: isKkiapayReady() && canPay(order) && !(order.payment_provider === "stripe" && order.payment_status === "en_cours") };
});

export const startKkiapayPayment = createServerFn({ method: "POST" }).validator(accessSchema).handler(async ({ data, context }) => {
  const { isKkiapayReady, kkiapayKeys } = await import("@/lib/kkiapay.server");
  const { openPaymentOrder, assertPayableVendor } = await import("@/lib/payment-access.server");
  const { withPaymentLock, paymentError } = await import("@/lib/payment-lock.server");
  const { canPay } = await import("@/lib/payment-status");
  if (!isKkiapayReady()) throw paymentError("Kkiapay est indisponible tant que sa configuration de production est incomplète.", 503);
  const { service, order } = await openPaymentOrder(context, data);
  return withPaymentLock(service, order.id, async (fresh) => {
    if (!canPay(fresh)) throw paymentError("Cette commande ne peut plus être réglée.");
    await assertPayableVendor(service, fresh, "live");
    if (fresh.payment_status === "en_cours") throw paymentError("Un paiement est déjà en vérification. Ne payez pas une seconde fois.");
    const amount = Number(fresh.total_xof);
    if (!Number.isSafeInteger(amount) || amount <= 0) throw paymentError("Montant invalide.");
    const token = crypto.randomUUID();
    const attempt = await service.entities.PaymentAttempt.create({ order_id: fresh.id, provider: "kkiapay", expected_amount: amount, currency: "xof", environment: "live", state: "pending", correlation_token: token });
    await service.entities.Order.update(fresh.id, { payment_provider: "kkiapay", payment_method: "en_ligne", payment_status: "en_cours", payment_attempt_id: attempt.id, payment_expected_amount: amount, payment_currency: "xof", payment_environment: "live", status: "en_attente_paiement" });
    return { amount, public_key: kkiapayKeys().publicKey, state_data: JSON.stringify({ order_id: fresh.id, attempt_id: attempt.id, token }) };
  });
});

// A browser callback never settles an order; the verified webhook does.
export const confirmKkiapayPayment = createServerFn({ method: "POST" }).validator(accessSchema.extend({ transaction_id: z.string().min(3).max(80) })).handler(async ({ data, context }) => {
  const { openPaymentOrder } = await import("@/lib/payment-access.server");
  const { order } = await openPaymentOrder(context, data);
  return { pending: order.payment_status !== "regle", status: order.payment_status };
});