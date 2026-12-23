import { createFileRoute } from "@tanstack/react-router";
import { secrets } from "base44:runtime";

const TOLERANCE_SECONDS = 300;

/** Vérification de la signature Stripe (HMAC SHA-256, en-tête `stripe-signature`). */
async function isValidSignature(payload, header, secret) {
  const parts = {};
  for (const chunk of String(header || "").split(",")) {
    const [key, value] = chunk.split("=");
    if (key && value) parts[key.trim()] = value.trim();
  }
  if (!parts.t || !parts.v1) return false;
  if (Math.abs(Date.now() / 1000 - Number(parts.t)) > TOLERANCE_SECONDS) return false;

  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    cryptoKey,
    new TextEncoder().encode(`${parts.t}.${payload}`),
  );
  const expected = [...new Uint8Array(signature)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  if (expected.length !== parts.v1.length) return false;
  let difference = 0;
  for (let index = 0; index < expected.length; index += 1) {
    difference |= expected.charCodeAt(index) ^ parts.v1.charCodeAt(index);
  }
  return difference === 0;
}

async function releaseStock(service, order) {
  for (const hold of order.stock_holds || []) {
    const product = await service.entities.Product.get(hold.product_id).catch(() => null);
    if (!product) continue;
    await service.entities.Product.update(product.id, {
      reserved_qty: Math.max(0, Number(product.reserved_qty || 0) - Number(hold.qty || 0)),
    });
  }
}

async function confirmStock(service, order) {
  for (const hold of order.stock_holds || []) {
    const product = await service.entities.Product.get(hold.product_id).catch(() => null);
    if (!product) continue;
    const stock = Number(product.stock_qty ?? -1);
    await service.entities.Product.update(product.id, {
      ...(stock >= 0 ? { stock_qty: Math.max(0, stock - Number(hold.qty || 0)) } : {}),
      reserved_qty: Math.max(0, Number(product.reserved_qty || 0) - Number(hold.qty || 0)),
    });
  }
}

export const Route = createFileRoute("/api/public-routes/stripe-webhook")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const secret = secrets.get("STRIPE_WEBHOOK_SECRET");
        if (!secret) return Response.json({ error: "not_configured" }, { status: 503 });

        const payload = await request.text();
        const valid = await isValidSignature(
          payload,
          request.headers.get("stripe-signature"),
          secret,
        );
        if (!valid) return Response.json({ error: "invalid_signature" }, { status: 400 });

        let event;
        try {
          event = JSON.parse(payload);
        } catch {
          return Response.json({ error: "invalid_payload" }, { status: 400 });
        }

        const type = event?.type;
        const session = event?.data?.object;
        const service = context.getBase44().asServiceRole;

        if (type === "checkout.session.expired") {
          const expiredId = session?.metadata?.order_id || session?.client_reference_id;
          const expired = expiredId
            ? await service.entities.Order.get(expiredId).catch(() => null)
            : null;
          if (expired && expired.payment_status !== "regle") {
            await releaseStock(service, expired);
            await service.entities.Order.update(expired.id, {
              payment_status: "a_regler",
              stock_holds: [],
              stock_hold_until: "",
            });
          }
          return Response.json({ received: true });
        }

        if (
          type !== "checkout.session.completed" &&
          type !== "checkout.session.async_payment_succeeded"
        ) {
          return Response.json({ received: true });
        }

        // Charge de test de la plateforme : ce n'est pas une commande client.
        if (session?.metadata?.base44_test_checkout === "true") {
          return Response.json({ received: true });
        }
        if (session?.payment_status !== "paid") {
          return Response.json({ received: true, pending: true });
        }

        const orderId = session?.metadata?.order_id || session?.client_reference_id;
        const order = orderId
          ? await service.entities.Order.get(orderId).catch(() => null)
          : null;
        if (!order) return Response.json({ received: true });

        if (
          Number(session.amount_total) !== Number(order.total_xof) ||
          String(session.currency || "").toLowerCase() !== "xof"
        ) {
          console.error(
            "Stripe webhook: montant incohérent",
            order.id,
            session.amount_total,
            order.total_xof,
            session.currency,
          );
          return Response.json({ error: "amount_mismatch" }, { status: 409 });
        }

        if (order.payment_status === "regle") {
          return Response.json({ received: true, duplicate: true });
        }

        await confirmStock(service, order);

        const paid = await service.entities.Order.update(order.id, {
          payment_status: "regle",
          payment_provider: "stripe",
          payment_reference: session.payment_intent || session.id,
          paid_at: new Date().toISOString(),
          status: ["en_attente", "en_attente_paiement", "paiement_en_cours"].includes(order.status)
            ? "payee"
            : order.status,
          stock_holds: [],
          stock_hold_until: "",
        });

        const { afterPaymentConfirmed } = await import("@/lib/order-events.server");
        await afterPaymentConfirmed(service, paid);

        return Response.json({ received: true });
      },
    },
  },
});