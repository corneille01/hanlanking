const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
const refuse = (message) => Object.assign(new Error(message), { status: 409 });

/** Remise calculée uniquement côté serveur. */
export async function applyCoupon(service, rawCode, subtotal) {
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) return { coupon_code: "", discount_xof: 0 };
  const [coupon] = listOf(await service.entities.Coupon.filter({ code, active: true }, { limit: 1 }));
  // Un coupon sans date valide est refusé.
  if (!coupon || !(Date.parse(coupon.expires_at) > Date.now())) throw refuse("Code promo invalide ou expiré.");
  if (subtotal < coupon.min_xof) throw refuse(`Ce code demande au moins ${coupon.min_xof} FCFA.`);
  const used = listOf(
    await service.entities.Order.filter({ coupon_code: code, status: { $ne: "annulee" } }, { limit: coupon.max_uses }),
  );
  if (used.length >= coupon.max_uses) throw refuse("Ce code a atteint sa limite d'utilisation.");
  return { coupon_code: code, discount_xof: Math.floor((subtotal * coupon.percent) / 100) };
}
