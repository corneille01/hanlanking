import { courierSearchMoment } from "@/lib/delivery";
import { CROWN_CAP, crownsForOrder } from "@/lib/crowns";
import { notify } from "@/lib/notify.server";

const orderLink = (order) => `/commandes/${order.id}?code=${order.access_code || ""}`;

async function grantCrowns(service, order) {
  if (!order.customer_user_id) return 0;
  const points = crownsForOrder(order.total_xof);
  if (points <= 0) return 0;

  const key = `order-${order.id}`;
  const existing = await service.entities.CrownEntry.filter(
    { idempotency_key: key },
    { limit: 1 },
  );
  const items = Array.isArray(existing) ? existing : (existing?.items ?? []);
  if (items.length) return 0;

  // Plafond du portefeuille : au-delà, la commande ne crédite plus rien.
  const aggregate = await service.entities.CrownEntry.aggregate({
    query: { user_id: order.customer_user_id },
    sum: ["points"],
  });
  const balance = Number(aggregate?.rows?.[0]?.sum_points || 0);
  const granted = Math.min(points, Math.max(0, CROWN_CAP - balance));
  if (granted <= 0) return 0;

  await service.entities.CrownEntry.create({
    user_id: order.customer_user_id,
    user_email: order.customer_email || "",
    points: granted,
    kind: "acquisition",
    reason: `Commande ${order.reference}`,
    order_id: order.id,
    idempotency_key: key,
  });

  await service.entities.Order.update(order.id, { crowns_earned: granted });

  await notify(service, {
    user_id: order.customer_user_id,
    user_email: order.customer_email,
    kind: "recompense",
    title: `+${granted} cochon${granted > 1 ? "s" : ""}`,
    body: `Merci pour la commande ${order.reference}. Vos cochons couronnés sont crédités.`,
    action_url: "/couronnes",
    dedupe_key: `crowns-${order.id}`,
  });

  return granted;
}

/** Effets de bord d'un changement de statut de commande, tous idempotents. */
export async function afterOrderStatusChange(service, order, status) {
  const link = orderLink(order);

  if (status === "prete") {
    await notify(service, {
      user_id: order.customer_user_id,
      user_email: order.customer_email,
      kind: "preparation",
      title: "Votre commande est prête",
      body: `Commande ${order.reference} : présentez votre code de retrait chez ${order.vendor_name}.`,
      action_url: link,
      dedupe_key: `ready-${order.id}`,
    });
  }

  if (status === "livreur_attribue" || status === "en_livraison") {
    await notify(service, {
      user_id: order.customer_user_id,
      user_email: order.customer_email,
      kind: "livreur",
      title: status === "en_livraison" ? "Votre commande est en route" : "Un livreur est attribué",
      body: `Commande ${order.reference} : suivez l'avancement sur votre page de commande.`,
      action_url: link,
      dedupe_key: `${status}-${order.id}`,
    });
  }

  if (status === "annulee" || status === "remboursee") {
    await notify(service, {
      user_id: order.customer_user_id,
      user_email: order.customer_email,
      kind: "incident",
      title: status === "annulee" ? "Commande annulée" : "Commande remboursée",
      body: `Commande ${order.reference} chez ${order.vendor_name}.`,
      action_url: link,
      dedupe_key: `closed-${order.id}`,
    });
  }

  if (status === "livree" || status === "remise") {
    await grantCrowns(service, order);
  }

  return order;
}

/** Paiement confirmé : notification et programmation de la recherche du livreur. */
export async function afterPaymentConfirmed(service, order) {
  await notify(service, {
    user_id: order.customer_user_id,
    user_email: order.customer_email,
    kind: "paiement",
    title: "Paiement confirmé",
    body: `Commande ${order.reference} réglée. ${order.vendor_name} est prévenu.`,
    action_url: orderLink(order),
    dedupe_key: `paid-${order.id}`,
  });

  if (order.mode !== "livraison" || order.courier_search_at) return order;

  const vendor = await service.entities.Vendor.get(order.vendor_id).catch(() => null);
  const searchAt = courierSearchMoment(
    order.paid_at || new Date().toISOString(),
    vendor?.prep_minutes,
  );
  if (!searchAt) return order;

  return service.entities.Order.update(order.id, { courier_search_at: searchAt });
}