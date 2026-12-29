import { isPaymentConfirmed } from "@/lib/payment-status";
import { nextStatus } from "@/lib/order-status";
import { paymentError, withPaymentLock } from "@/lib/payment-lock.server";
import { afterOrderStatusChange } from "@/lib/order-events.server";
import { refundPayment } from "@/lib/refund.server";
import { readStripeSession, verifyStripeSession } from "@/lib/stripe-verification.server";
import { applyVerifiedPayment } from "@/lib/payment.server";
import { releasePaymentStock } from "@/lib/payment-stock.server";

export async function changeOperationalStatus({ service, order, data, context }) {
  return withPaymentLock(service, order.id, async (fresh) => {
    if (["payee", "remboursee", "paiement_en_cours", "en_attente_paiement", "en_attente"].includes(data.status)) throw paymentError("Le statut financier ne peut pas être déclaré manuellement.", 403);
    if (data.status === fresh.status) return fresh;
    if (fresh.mode === "livraison" && ["remise", "livree"].includes(data.status)) {
      throw paymentError("Seule la confirmation du client clôture une livraison.", 403);
    }
    if (["annulee", "remboursee", "livree", "remise"].includes(fresh.status)) throw paymentError("Cette commande est clôturée.");
    if (data.status !== "annulee") {
      if (fresh.payment_issue) throw paymentError("Un incident sur cette commande doit être régularisé avant sa préparation.");
      if (!isPaymentConfirmed(fresh)) throw paymentError("Le prestataire doit confirmer le paiement avant toute préparation.");
      if (context.user.role !== "admin" && nextStatus(fresh.status) !== data.status) throw paymentError("Respectez les étapes : accepter, préparer, puis remettre.");
    }
    if (["remise", "livree"].includes(data.status) && context.user.role !== "admin" &&
        String(data.pickup_code || "").trim().toUpperCase() !== String(fresh.pickup_code || "").trim().toUpperCase()) {
      throw paymentError("Le code de retrait présenté par le client est incorrect.");
    }
    let refundPending = false;
    if (data.status === "annulee" && isPaymentConfirmed(fresh)) {
      if (fresh.payment_provider === "stripe" && !fresh.stripe_session_id) throw paymentError("Réconciliez le paiement Stripe avant de rembourser.");
      const result = await refundPayment(fresh);
      if (fresh.payment_provider === "kkiapay") {
        // Kkiapay n'expose pas de remboursement vérifiable ici : alerte, jamais un remboursement supposé.
        refundPending = true;
        await service.entities.PaymentAlert.create({
          kind: "refund_not_reflected",
          severity: "high",
          order_id: fresh.id,
          reference: fresh.reference,
          provider: "kkiapay",
          status: "open",
          detected_at: new Date().toISOString(),
          dedupe_key: `reconcile-refund_not_reflected-${fresh.id}`,
          message: `Commande ${fresh.reference} annulée alors que la transaction Kkiapay reste encaissée. Remboursement à effectuer.`,
        });
      } else if (!result.refunded && !result.pending) {
        throw paymentError("Remboursement non confirmé : la commande n'a pas été annulée.");
      } else {
        refundPending = Boolean(result.pending);
      }
      if (fresh.payment_provider === "stripe" && !refundPending) {
        const sessionId = fresh.stripe_session_id;
        if (!sessionId) throw paymentError("Réconciliez le paiement Stripe avant de rembourser.");
        const verified = await verifyStripeSession(service, fresh, await readStripeSession(sessionId));
        await applyVerifiedPayment(service, fresh, verified);
      }
    }
    const updated = await service.entities.Order.update(fresh.id, {
      status: data.status,
      ...(refundPending ? { payment_issue: "Remboursement Stripe demandé, confirmation en attente." } : {}),
    });
    if (data.status === "annulee" && fresh.stock_holds?.length) {
      await releasePaymentStock(service, fresh);
      await service.entities.Order.update(fresh.id, { stock_holds: [], stock_hold_until: "" });
    }
    await afterOrderStatusChange(service, updated, data.status);
    return updated;
  });
}