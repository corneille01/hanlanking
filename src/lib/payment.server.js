import { afterPaymentConfirmed } from "@/lib/order-events.server";
import { recordVendorPayout } from "@/lib/payout.server";

/** Les quantités réservées deviennent du stock réellement vendu. */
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

/**
 * Paiement confirmé par le prestataire : la commande est réglée, le stock est
 * validé, le reversement du professionnel est enregistré et la préparation
 * démarre immédiatement. Appelé après vérification serveur uniquement.
 */
export async function markOrderPaid(service, order, { provider, reference }) {
  await confirmStock(service, order);

  const paid = await service.entities.Order.update(order.id, {
    payment_status: "regle",
    payment_provider: provider,
    payment_reference: reference || "",
    paid_at: new Date().toISOString(),
    status: ["en_attente", "en_attente_paiement", "paiement_en_cours", "payee"].includes(
      order.status,
    )
      ? "en_preparation"
      : order.status,
    stock_holds: [],
    stock_hold_until: "",
  });

  const payout = await recordVendorPayout(service, paid);
  await afterPaymentConfirmed(service, paid);

  return { order: paid, payout };
}