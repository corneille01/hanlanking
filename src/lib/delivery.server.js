import { courierSearchMoment } from "@/lib/delivery";
import { notify } from "@/lib/notify.server";

/**
 * Catalogue des partenaires de livraison. Aucun de ces services n'expose
 * aujourd'hui d'API de livraison à la demande ouverte et contractée pour le
 * Bénin : l'intégration suppose une convention signée et des identifiants
 * fournis par le partenaire. Rien n'est simulé ici.
 */
export const PARTNER_CATALOG = {
  yango: {
    name: "Yango",
    api_ready: false,
    requirement:
      "Convention Yango Delivery Bénin et identifiants API fournis par le partenaire.",
  },
  "4u": {
    name: "4U",
    api_ready: false,
    requirement: "Convention 4U et accès à son interface de commande.",
  },
  manuel: {
    name: "Livreur indépendant",
    api_ready: true,
    requirement: "Tarif saisi par le professionnel, sans API.",
  },
};

/** Devis d'un partenaire : impossible tant que l'API n'est pas contractée. */
export async function partnerQuote(partner) {
  const catalog = PARTNER_CATALOG[partner?.slug];
  if (!catalog || !partner?.api_ready) {
    throw Object.assign(
      new Error(
        `${partner?.name || "Ce partenaire"} n'expose pas d'API accessible : la demande de livreur se fait après signature du contrat de partenariat.`,
      ),
      { status: 409 },
    );
  }
  return null;
}

/**
 * Déclenche la recherche du livreur quand l'échéance est atteinte.
 * Jamais pour une commande non payée. Idempotent.
 */
export async function maybeDispatchCourier(service, order, vendor) {
  if (!order) return order;
  if (order.payment_status !== "regle") return order;
  if (order.delivery_status !== "a_rechercher") return order;

  const due = order.courier_search_at ? new Date(order.courier_search_at).getTime() : 0;
  if (due && Date.now() < due) return order;

  const updated = await service.entities.Order.update(order.id, {
    delivery_status: "recherche_en_cours",
    courier_requested_at: order.courier_requested_at || new Date().toISOString(),
    status: order.status === "en_preparation" ? "livreur_recherche" : order.status,
  });

  await notify(service, {
    user_id: order.customer_user_id,
    user_email: order.customer_email,
    kind: "livreur",
    title: "Recherche du livreur lancée",
    body: `La commande ${order.reference} part bientôt en livraison : nous cherchons un livreur.`,
    action_url: `/commandes/${order.id}?code=${order.access_code || ""}`,
    dedupe_key: `courier-search-${order.id}`,
  });

  if (vendor?.owner_email) {
    await notify(service, {
      user_email: vendor.owner_email,
      kind: "livreur",
      title: "Livreur à confirmer",
      body: `Commande ${order.reference} : la recherche du livreur a démarré. Attribuez le livreur dès qu'il est connu.`,
      action_url: `/pro`,
      dedupe_key: `courier-search-pro-${order.id}`,
    });
  }

  return updated;
}

/** Échéance de recherche, calculée à partir du temps de préparation du professionnel. */
export function scheduleCourier(order, prepMinutes) {
  if (order.mode !== "livraison") return "";
  return courierSearchMoment(order.paid_at || new Date().toISOString(), prepMinutes);
}