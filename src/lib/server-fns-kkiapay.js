import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
const refuse = (message, status = 400) => Object.assign(new Error(message), { status });

const accessSchema = z.object({
  order_id: z.string().min(1).max(80),
  code: z.string().max(80).optional(),
});

/** Le client peut-il régler cette commande ? Compte propriétaire, code de suivi ou administration. */
async function openOrder(context, data) {
  const service = context.getBase44().asServiceRole;
  const order = await service.entities.Order.get(data.order_id).catch(() => null);
  if (!order) return { service, order: null, allowed: false };

  const user = await context
    .getBase44()
    .auth.me()
    .catch(() => null);
  const allowed =
    (user && (user.role === "admin" || order.customer_user_id === user.id)) ||
    Boolean(data.code && order.access_code && data.code === order.access_code);

  return { service, order, allowed };
}

/**
 * Prépare l'ouverture du widget Kkiapay : montant lu sur la commande, jamais
 * fourni par le navigateur.
 */
export const getKkiapayPayment = createServerFn({ method: "POST" })
  .validator(accessSchema)
  .handler(async ({ data, context }) => {
    const { isKkiapayReady, kkiapayKeys } = await import("@/lib/kkiapay.server");
    if (!isKkiapayReady()) return { enabled: false };

    const { publicKey, sandbox } = kkiapayKeys();
    const { order, allowed } = await openOrder(context, data);
    if (!order) return { enabled: true, error: "Commande introuvable." };
    if (!allowed) {
      return { enabled: true, error: "Cette commande n'est pas accessible depuis ce compte." };
    }
    if (order.payment_status === "regle") return { enabled: true, alreadyPaid: true };
    if (order.status === "annulee" || order.status === "remboursee") {
      return { enabled: true, error: "Cette commande a été annulée." };
    }

    const amount = Math.round(Number(order.total_xof) || 0);
    if (amount <= 0) return { enabled: true, error: "Le montant de la commande est invalide." };

    return {
      enabled: true,
      public_key: publicKey,
      sandbox,
      amount,
      order_id: order.id,
    };
  });

/** Vérification serveur du paiement Kkiapay, puis commande réglée et préparation lancée. */
export const confirmKkiapayPayment = createServerFn({ method: "POST" })
  .validator(accessSchema.extend({ transaction_id: z.string().min(3).max(80) }))
  .handler(async ({ data, context }) => {
    const { verifyKkiapayTransaction } = await import("@/lib/kkiapay.server");
    const { markOrderPaid } = await import("@/lib/payment.server");

    const { service, order, allowed } = await openOrder(context, data);
    if (!order) throw refuse("Commande introuvable.", 404);
    if (!allowed) throw refuse("Cette commande n'est pas accessible depuis ce compte.", 403);
    if (order.payment_status === "regle") return { alreadyPaid: true };

    const transaction = await verifyKkiapayTransaction(data.transaction_id);
    if (String(transaction?.status || "").toUpperCase() !== "SUCCESS") {
      throw refuse("Kkiapay n'a pas confirmé ce paiement.", 409);
    }
    if (Math.round(Number(transaction.amount) || 0) !== Math.round(Number(order.total_xof) || 0)) {
      throw refuse("Le montant payé ne correspond pas à la commande.", 409);
    }

    // Une transaction ne peut régler qu'une seule commande.
    const used = await service.entities.Order.filter(
      { payment_reference: data.transaction_id, payment_status: "regle" },
      { limit: 1 },
    );
    if (listOf(used).some((item) => item.id !== order.id)) {
      throw refuse("Cette transaction a déjà réglé une autre commande.", 409);
    }

    const result = await markOrderPaid(service, order, {
      provider: "kkiapay",
      reference: data.transaction_id,
    });
    return { ok: true, status: result.order.status };
  });