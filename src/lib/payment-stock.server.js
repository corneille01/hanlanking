import { paymentError } from "@/lib/payment-lock.server";

// Each stock mutation and its replay marker are in the same product update.
export async function confirmPaymentStock(service, order) {
  for (const hold of order.stock_holds || []) {
    const product = await service.entities.Product.get(hold.product_id);
    const operations = product.applied_payment_orders || [];
    if (operations.includes(order.id)) continue;
    const qty = Number(hold.qty);
    const stock = Number(product.stock_qty ?? -1);
    const reserved = operations.includes(`release:${order.id}`) ? 0 : Math.min(qty, Number(product.reserved_qty || 0));
    const result = await service.entities.Product.updateMany({
      id: product.id, applied_payment_orders: { $ne: order.id },
      ...(stock >= 0 ? { stock_qty: { $gte: qty } } : {}), reserved_qty: { $gte: reserved },
    }, { $inc: { ...(stock >= 0 ? { stock_qty: -qty } : {}), reserved_qty: -reserved }, $addToSet: { applied_payment_orders: order.id } });
    if (result.updated !== 1) throw paymentError("Paiement encaissé, réservation de stock à régulariser.", 503);
  }
}

export async function releasePaymentStock(service, order) {
  for (const hold of order.stock_holds || []) {
    const product = await service.entities.Product.get(hold.product_id);
    if ((product.applied_payment_orders || []).includes(order.id)) continue;
    const reserved = Math.min(Number(hold.qty), Number(product.reserved_qty || 0));
    await service.entities.Product.updateMany({
      id: product.id, applied_payment_orders: { $nin: [order.id, `release:${order.id}`] }, reserved_qty: { $gte: reserved },
    }, { $inc: { reserved_qty: -reserved }, $addToSet: { applied_payment_orders: `release:${order.id}` } });
  }
}