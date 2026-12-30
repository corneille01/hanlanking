import { createServerFn } from "@tanstack/react-start";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

// Coordonnées privées : jamais transmises au public, même pour une carte.
const PRIVATE_VENDOR_FIELDS = [
  "phone",
  "whatsapp",
  "email",
  "owner_name",
  "owner_phone",
  "proof_uri",
  "contact_name",
  "ifu",
  "owner_email",
  "search_text",
];

const publicVendor = (vendor) => {
  const copy = { ...vendor };
  for (const field of PRIVATE_VENDOR_FIELDS) delete copy[field];
  return copy;
};

// Commandes réellement honorées : remises au client ou livrées.
const HONORED = ["livree", "remise"];
// Paiements qui disqualifient une commande : échec, annulation, remboursement.
const EXCLUDED_PAYMENT = ["echoue", "annule", "rembourse", "conteste"];

const WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * TENDANCES : les trois points de vente qui ont honoré le plus de commandes
 * sur les 24 dernières heures glissantes. Le classement est calculé côté
 * serveur à chaque appel, par établissement, sans jamais exposer de montant.
 *
 * Départage déterministe et indépendant du chiffre d'affaires : nombre de
 * commandes, puis la première commande honorée (la plus ancienne), puis le nom.
 */
export const getTrends = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const service = context.getBase44().asServiceRole;
  const since = new Date(Date.now() - WINDOW_MS).toISOString();

  const page = await service.entities.Order.filter(
    { status: { $in: HONORED }, updated_date: { $gte: since } },
    { sort: "-updated_date", limit: 400 },
  );

  const orders = listOf(page).filter((order) => {
    if (!order.vendor_id) return false;
    if (EXCLUDED_PAYMENT.includes(order.payment_status)) return false;
    // Une commande intégralement remboursée n'est pas honorée.
    const total = Number(order.total_xof || 0);
    const refunded = Number(order.payment_refunded_amount || 0);
    if (total > 0 && refunded >= total) return false;
    return true;
  });

  const tally = new Map();
  for (const order of orders) {
    const entry = tally.get(order.vendor_id) || {
      count: 0,
      first: order.updated_date,
      name: order.vendor_name || "",
    };
    entry.count += 1;
    if (order.updated_date < entry.first) entry.first = order.updated_date;
    tally.set(order.vendor_id, entry);
  }

  const ranked = [...tally.entries()]
    .sort(
      (a, b) =>
        b[1].count - a[1].count ||
        a[1].first.localeCompare(b[1].first) ||
        a[1].name.localeCompare(b[1].name, "fr"),
    )
    .slice(0, 3);

  if (!ranked.length) return { entries: [], window_from: since };

  const [vendorsPage, offersPage] = await Promise.all([
    service.entities.Vendor.filter(
      { id: { $in: ranked.map(([id]) => id) }, status: "publie" },
      { limit: 3 },
    ),
    service.entities.CrownOffer.filter({ is_active: true }, { limit: 300 }),
  ]);

  const rewardVendors = new Set(
    listOf(offersPage)
      .filter((offer) => Number(offer.quantity_claimed || 0) < Number(offer.quantity_total || 0))
      .map((offer) => offer.vendor_id),
  );
  const byId = new Map(listOf(vendorsPage).map((vendor) => [vendor.id, vendor]));

  // L'ordre du classement est conservé ; une fiche non publiée disparaît.
  const entries = ranked
    .filter(([id]) => byId.has(id))
    .map(([id]) => ({
      ...publicVendor(byId.get(id)),
      crown_rewards_available: rewardVendors.has(id),
    }));

  return { entries, window_from: since };
});