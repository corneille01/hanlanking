const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

/**
 * Reversement au professionnel, déclenché par le paiement confirmé.
 *
 * Kkiapay ne propose pas d'API publique de transfert vers un tiers : le
 * montant dû est donc calculé et enregistré ici avec le numéro Mobile Money du
 * professionnel, pour que le reversement Kkiapay (mode instantané du compte
 * marchand) le verse. La commande, elle, passe en préparation immédiatement.
 */
export async function recordVendorPayout(service, order) {
  if (order.payment_environment === "test") return 0;
  const existing = await service.entities.Payout.filter(
    { order_id: order.id },
    { limit: 1 },
  );
  const already = listOf(existing)[0];
  if (already) return already;

  const vendor = await service.entities.Vendor.get(order.vendor_id).catch(() => null);
  const phone = String(vendor?.payout_phone || vendor?.phone || "").trim();
  const total = Math.round(Number(order.total_xof) || 0);
  const commission = Math.round(Number(order.delivery_commission_xof) || 0);

  return service.entities.Payout.create({
    order_id: order.id,
    order_reference: order.reference || "",
    vendor_id: order.vendor_id,
    vendor_name: order.vendor_name || "",
    vendor_owner_email: vendor?.owner_email || "",
    payout_phone: phone,
    total_xof: total,
    commission_xof: commission,
    amount_xof: Math.max(0, total - commission),
    provider: order.payment_provider || "kkiapay",
    reference: order.payment_reference || "",
    status: vendor?.is_demo || !vendor?.owner_email ? "echoue" : phone ? "a_reverser" : "telephone_manquant",
    note: vendor?.is_demo || !vendor?.owner_email ? "Reversement suspendu : aucun compte professionnel réel rattaché." : phone ? "" : "Numéro de reversement à renseigner par le professionnel.",
  });
}