export const paymentError = (message, status = 409) => Object.assign(new Error(message), { status });
export const paymentItems = (page) => Array.isArray(page) ? page : (page?.items || []);

// Compare-and-set on one order serializes providers, retries and financial effects.
export async function withPaymentLock(service, orderId, action) {
  const token = crypto.randomUUID();
  const result = await service.entities.Order.updateMany({
    id: orderId,
    $or: [
      { payment_lock_until: { $exists: false } },
      { payment_lock_until: null },
      { payment_lock_until: "" },
      { payment_lock_until: { $lte: new Date().toISOString() } },
    ],
  }, { $set: { payment_lock_token: token, payment_lock_until: new Date(Date.now() + 120000).toISOString() } });
  if (result.updated !== 1) {
    console.warn("payment_lock_refused", orderId, JSON.stringify(result));
    throw paymentError("Une vérification de paiement est déjà en cours. Réessayez dans un instant.", 503);
  }
  try {
    return await action(await service.entities.Order.get(orderId));
  } finally {
    await service.entities.Order.updateMany({ id: orderId, payment_lock_token: token }, {
      $set: { payment_lock_until: "", payment_lock_token: "" },
    });
  }
}