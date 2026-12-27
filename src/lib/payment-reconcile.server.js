import { paymentItems, withPaymentLock } from "@/lib/payment-lock.server";
import { readStripeSession, verifyStripeSession } from "@/lib/stripe-verification.server";
import { applyVerifiedPayment } from "@/lib/payment.server";
import { verifyKkiapayTransaction, isKkiapayReady } from "@/lib/kkiapay.server";
import { notify } from "@/lib/notify.server";

const MAX_ORDERS = 25;
const PENDING_MINUTES = 60;
const WEBHOOK_MINUTES = 15;
const LOOKBACK_DAYS = 7;
const REFUND_STATES = ["refunded", "partially_refunded", "disputed"];

const openKey = (kind, orderId) => `reconcile-${kind}-${orderId}`;

async function raise(service, admins, issue) {
  const key = openKey(issue.kind, issue.order_id);
  const existing = paymentItems(
    await service.entities.PaymentAlert.filter({ dedupe_key: key, status: "open" }, { limit: 1 }),
  )[0];
  if (existing) return existing;
  const record = await service.entities.PaymentAlert.create({
    ...issue,
    status: "open",
    dedupe_key: key,
    detected_at: new Date().toISOString(),
  });
  for (const admin of admins.slice(0, 10)) {
    await notify(service, {
      user_id: admin.id,
      user_email: admin.email,
      kind: "incident",
      title: "Incohérence de paiement détectée",
      body: issue.message,
      action_url: `/commandes/${issue.order_id}`,
      dedupe_key: `${key}-${admin.id}`,
    });
  }
  return record;
}

async function resolve(service, kind, orderId) {
  await service.entities.PaymentAlert.updateMany(
    { dedupe_key: openKey(kind, orderId), status: "open" },
    { $set: { status: "resolved", resolved_at: new Date().toISOString() } },
  );
}

const minutesSince = (value) => {
  const time = Date.parse(value || "");
  return Number.isFinite(time) ? (Date.now() - time) / 60000 : Infinity;
};

async function stripeSessionOf(order) {
  if (order.stripe_session_id) return order.stripe_session_id;
  if (String(order.payment_reference || "").startsWith("cs_")) return order.payment_reference;
  return "";
}

/**
 * Rapproche une commande Stripe. Une correction n'est appliquée que lorsque
 * l'API Stripe confirme elle-même l'encaissement, le remboursement ou la
 * contestation : une lecture ambiguë ne produit jamais un paiement réussi.
 */
async function reconcileStripe(service, admins, order, summary) {
  const reference = String(order.payment_reference || "");
  const testReference =
    reference.startsWith("cs_test_") ||
    reference.startsWith("pi_test_") ||
    order.payment_environment === "test";
  // Un encaissement d'essai ne doit jamais compter comme un paiement réel.
  if (testReference && ["regle", "partiellement_rembourse", "conteste"].includes(order.payment_status)) {
    await raise(service, admins, {
      kind: "provider_mismatch",
      severity: "critical",
      order_id: order.id,
      reference: order.reference,
      provider: "stripe",
      message: `Commande ${order.reference} : paiement d'essai comptabilisé comme encaissement réel. Aucun débit client à confirmer.`,
    });
    summary.alerts += 1;
    return;
  }

  const sessionId = await stripeSessionOf(order);
  if (!sessionId) {
    if (order.payment_status === "regle") {
      await raise(service, admins, {
        kind: "order_paid_unverified",
        severity: "critical",
        order_id: order.id,
        reference: order.reference,
        provider: "stripe",
        message: `Commande ${order.reference} indiquée payée par Stripe sans session de paiement vérifiable.`,
      });
      summary.alerts += 1;
    }
    return;
  }

  let verified;
  try {
    verified = await verifyStripeSession(service, order, await readStripeSession(sessionId));
  } catch (error) {
    // Une lecture impossible n'est pas une incohérence confirmée : on n'écrit rien.
    summary.skipped += 1;
    return;
  }

  const paidLocally = ["regle", "partiellement_rembourse", "conteste"].includes(order.payment_status);

  if (verified.state === "succeeded" && !paidLocally) {
    await withPaymentLock(service, order.id, async (fresh) => applyVerifiedPayment(service, fresh, verified));
    await resolve(service, "paid_not_recorded", order.id);
    await resolve(service, "pending_too_long", order.id);
    summary.corrected += 1;
    return;
  }

  if (REFUND_STATES.includes(verified.state) && order.payment_status !== verified.state) {
    await withPaymentLock(service, order.id, async (fresh) => applyVerifiedPayment(service, fresh, verified));
    await resolve(service, "refund_not_reflected", order.id);
    summary.corrected += 1;
    return;
  }

  if (order.payment_status === "regle" && verified.state !== "succeeded" && !REFUND_STATES.includes(verified.state)) {
    await raise(service, admins, {
      kind: "order_paid_unverified",
      severity: "critical",
      order_id: order.id,
      reference: order.reference,
      provider: "stripe",
      message: `Commande ${order.reference} indiquée payée, mais Stripe ne confirme pas l'encaissement.`,
    });
    summary.alerts += 1;
  }

  if (order.payment_status === "en_cours" && minutesSince(order.updated_date) > PENDING_MINUTES) {
    await raise(service, admins, {
      kind: "pending_too_long",
      severity: "high",
      order_id: order.id,
      reference: order.reference,
      provider: "stripe",
      message: `Commande ${order.reference} : paiement en attente depuis plus de ${PENDING_MINUTES} minutes.`,
    });
    summary.alerts += 1;
  }

  if (["annulee", "remboursee"].includes(order.status) && order.payment_status === "regle") {
    await raise(service, admins, {
      kind: "refund_not_reflected",
      severity: "high",
      order_id: order.id,
      reference: order.reference,
      provider: "stripe",
      message: `Commande ${order.reference} annulée alors que le paiement reste encaissé : remboursement à vérifier chez Stripe.`,
    });
    summary.alerts += 1;
  }
}

async function reconcileKkiapay(service, admins, order, attempts, summary) {
  const settled = attempts.find((attempt) => attempt.state === "succeeded" && attempt.provider_reference);
  const reference = settled?.provider_reference || attempts.find((attempt) => attempt.provider_reference)?.provider_reference;

  if (order.payment_status === "regle" && !settled) {
    await raise(service, admins, {
      kind: "order_paid_unverified",
      severity: "critical",
      order_id: order.id,
      reference: order.reference,
      provider: "kkiapay",
      message: `Commande ${order.reference} indiquée payée par Kkiapay sans transaction vérifiée.`,
    });
    summary.alerts += 1;
    return;
  }

  if (!reference) {
    if (order.payment_status === "en_cours" && minutesSince(order.updated_date) > PENDING_MINUTES) {
      await raise(service, admins, {
        kind: "pending_too_long",
        severity: "high",
        order_id: order.id,
        reference: order.reference,
        provider: "kkiapay",
        message: `Commande ${order.reference} : paiement Mobile Money en attente sans transaction reçue depuis plus de ${PENDING_MINUTES} minutes.`,
      });
      summary.alerts += 1;
    }
    return;
  }

  if (!isKkiapayReady()) {
    summary.skipped += 1;
    return;
  }

  let transaction;
  try {
    transaction = await verifyKkiapayTransaction(reference);
  } catch {
    summary.skipped += 1;
    return;
  }
  if (String(transaction.status || "").toUpperCase() !== "SUCCESS") return;
  if (Number(transaction.amount) !== Number(order.total_xof)) return;

  if (order.payment_status !== "regle") {
    const attempt = attempts.find((item) => item.provider_reference === reference);
    await withPaymentLock(service, order.id, async (fresh) =>
      applyVerifiedPayment(service, fresh, {
        provider: "kkiapay",
        reference,
        state: "succeeded",
        amount: Number(transaction.amount),
        currency: "xof",
        environment: "live",
        attempt,
        paid_at: transaction.performed_at,
      }),
    );
    await resolve(service, "paid_not_recorded", order.id);
    summary.corrected += 1;
  }
}

/** Détecte et corrige uniquement les incohérences confirmées par le prestataire. */
export async function runPaymentReconciliation(service) {
  const summary = { checked: 0, corrected: 0, alerts: 0, skipped: 0 };
  const admins = paymentItems(await service.entities.User.filter({ role: "admin" }));
  const since = new Date(Date.now() - LOOKBACK_DAYS * 86400000).toISOString();

  const orders = paymentItems(
    await service.entities.Order.filter(
      { payment_provider: { $in: ["stripe", "kkiapay"] }, created_date: { $gte: since } },
      { sort: "-created_date", limit: MAX_ORDERS },
    ),
  );

  for (const order of orders) {
    summary.checked += 1;
    // Une commande en échec ne doit pas interrompre le rapprochement des autres.
    try {
      const attempts = paymentItems(
        await service.entities.PaymentAttempt.filter({ order_id: order.id }, { limit: 20 }),
      );

      const succeeded = attempts.filter((attempt) => attempt.state === "succeeded");
      const distinct = new Set(
        succeeded.map((attempt) => attempt.payment_intent_id || attempt.provider_reference),
      );
      if (distinct.size > 1) {
        await raise(service, admins, {
          kind: "double_charge",
          severity: "critical",
          order_id: order.id,
          reference: order.reference,
          provider: order.payment_provider,
          message: `Commande ${order.reference} : plusieurs encaissements distincts détectés. Remboursement à examiner.`,
        });
        summary.alerts += 1;
      }

      if (order.payment_provider === "stripe") await reconcileStripe(service, admins, order, summary);
      else await reconcileKkiapay(service, admins, order, attempts, summary);
    } catch (error) {
      console.error("reconcile_order_failed", order.id, error.message);
      summary.skipped += 1;
    }
  }

  // Événements reçus mais jamais traités : le webhook a échoué en cours de route.
  const stale = paymentItems(
    await service.entities.PaymentEvent.filter(
      { state: "received", created_date: { $lte: new Date(Date.now() - WEBHOOK_MINUTES * 60000).toISOString() } },
      { limit: 20 },
    ),
  );
  for (const event of stale) {
    if (!event.order_id) continue;
    await raise(service, admins, {
      kind: "webhook_unprocessed",
      severity: "high",
      order_id: event.order_id,
      reference: "",
      provider: event.provider,
      message: `Événement ${event.provider} ${event.event_type} reçu mais non traité.`,
    });
    summary.alerts += 1;
  }

  return summary;
}