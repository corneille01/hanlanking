import { createFileRoute } from "@tanstack/react-router";
import { secrets } from "base44:runtime";

const safeEqual = (left, right) => {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
};

/**
 * Notification de paiement Kkiapay (en-tête `x-kkiapay-secret`).
 * La transaction est revérifiée côté serveur avant toute écriture : le corps
 * de la requête ne suffit jamais à régler une commande.
 */
export const Route = createFileRoute("/api/public-routes/kkiapay-webhook")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const secret = secrets.get("KKIAPAY_WEBHOOK_SECRET");
        if (!secret) return Response.json({ error: "not_configured" }, { status: 503 });
        if (!safeEqual(request.headers.get("x-kkiapay-secret") || "", secret)) {
          return Response.json({ error: "invalid_signature" }, { status: 401 });
        }

        const payload = await request.json().catch(() => null);
        if (!payload) return Response.json({ error: "invalid_payload" }, { status: 400 });
        if (payload.isPaymentSucces !== true) return Response.json({ received: true });

        const orderId =
          payload?.stateData?.order_id || payload?.stateData?.orderId || payload?.data || "";
        if (!orderId) return Response.json({ received: true });

        const service = context.getBase44().asServiceRole;
        const order = await service.entities.Order.get(orderId).catch(() => null);
        if (!order || order.payment_status === "regle") {
          return Response.json({ received: true });
        }

        const { verifyKkiapayTransaction } = await import("@/lib/kkiapay.server");
        const { markOrderPaid } = await import("@/lib/payment.server");

        const transaction = await verifyKkiapayTransaction(payload.transactionId);
        if (String(transaction?.status || "").toUpperCase() !== "SUCCESS") {
          return Response.json({ received: true });
        }
        if (Math.round(Number(transaction.amount) || 0) !== Math.round(Number(order.total_xof) || 0)) {
          console.error("Kkiapay webhook: montant incohérent", order.id, transaction.amount);
          return Response.json({ error: "amount_mismatch" }, { status: 409 });
        }

        await markOrderPaid(service, order, {
          provider: "kkiapay",
          reference: payload.transactionId,
        });
        return Response.json({ received: true });
      },
    },
  },
});