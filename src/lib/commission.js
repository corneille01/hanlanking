/** Commissions PELIFY, en un seul endroit. */
export const PRODUCT_RATE = 0.1;
export const DELIVERY_RATE = 0.1;

const xof = (value) => Math.max(0, Math.round(Number(value) || 0));

export function split(base, rate) {
  const amount = xof(base);
  const commission = Math.round(amount * rate);
  return { commission, due: amount - commission };
}

export const vendorShare = (order, refunded = order.payment_refunded_amount) =>
  split(xof(order.subtotal_xof) - xof(order.discount_xof) - xof(refunded), PRODUCT_RATE);

export const deliveryShare = (order) =>
  split(xof(order.total_xof) - (xof(order.subtotal_xof) - xof(order.discount_xof)), DELIVERY_RATE);
