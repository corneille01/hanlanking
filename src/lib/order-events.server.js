import { courierSearchMoment } from "@/lib/delivery";
import {
  CROWN_CAP,
  CROWN_VALIDITY_DAYS,
  crownsForOrder,
  eligibleAmountXof,
  formatCochons,
  roundPoints,
} from "@/lib/crowns";
import { notify } from "@/lib/notify.server";
import { addDays } from "@/lib/crown-lots";
import { costsOf, loadSettings } from "@/lib/crowns.server";

const orderLink = (order) => `/commandes/${order.id}?code=${order.access_code || ""}`;

async function grantCrowns(service, order) {
  if (!order.customer_user_id) return 0;

  // Le professionnel doit avoir accepté de faire gagner des cochons.
  const vendor = await service.entities.Vendor.get(order.vendor_id).catch(() => null);
  if (!vendor || vendor.crown_earn !== true) return 0;

  const eligible = eligibleAmountXof(order);
  const points = crownsForOrder(eligible);
  if (points <= 0) return 0;

  const settings = await loadSettings(service);
  if (settings.is_active === false) return 0;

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
  const balance = roundPoints(aggregate?.rows?.[0]?.sum_points);
  const granted = roundPoints(Math.min(points, Math.max(0, CROWN_CAP - balance)));
  if (granted <= 0) return 0;

  await service.entities.CrownEntry.create({
    user_id: order.customer_user_id,
    user_email: order.customer_email || "",
    points: granted,
    kind: "acquisition",
    reason: `Commande ${order.reference} — ${order.vendor_name} · ${new Intl.NumberFormat("fr-FR").format(eligible)} FCFA`,
    order_id: order.id,
    expires_at: addDays(new Date(), Number(settings.validity_days || CROWN_VALIDITY_DAYS)),
    idempotency_key: key,
  });

  // Règle de prolongation : tous les lots encore valables repartent pour la durée.
  if (settings.extend_on_order === true) {
    await service.entities.CrownEntry.updateMany(
      {
        user_id: order.customer_user_id,
        kind: "acquisition",
        expires_at: { $gt: new Date().toISOString() },
      },
      { $set: { expires_at: addDays(new Date(), Number(settings.validity_days || CROWN_VALIDITY_DAYS)) } },
    );
  }

  await service.entities.Order.update(order.id, { crowns_earned: granted });

  await notify(service, {
    user_id: order.customer_user_id,
    user_email: order.customer_email,
    kind: "recompense",
    title: `+${formatCochons(granted)} cochon${granted === 1 ? "" : "s"}`,
    body: `Merci pour la commande ${order.reference}. Vos cochons du programme Roi cochon sont crédités et valables 45 jours.`,
    action_url: "/couronnes",
    dedupe_key: `crowns-${order.id}`,
  });

  const costs = costsOf(settings);
  const cheapest = Math.min(costs.boisson, costs.akassa, costs.piron);
  if (balance < cheapest && roundPoints(balance + granted) >= cheapest) {
    await notify(service, {
      user_id: order.customer_user_id,
      user_email: order.customer_email || "",
      kind: "recompense",
      title: "Une récompense est accessible",
      body: "Votre solde permet désormais de réclamer une récompense chez un professionnel participant.",
      action_url: "/couronnes",
      dedupe_key: `crowns-unlocked-${order.id}`,
    });
  }

  return granted;
}

/**
 * Annulation ou remboursement après crédit : correction négative traçable,
 * sans jamais rendre le solde négatif ni retirer des points déjà dépensés.
 */
async function revokeCrowns(service, order) {
  if (!order.customer_user_id) return 0;

  const acquisition = await service.entities.CrownEntry.filter(
    { idempotency_key: `order-${order.id}` },
    { limit: 1 },
  );
  const entry = (Array.isArray(acquisition) ? acquisition : (acquisition?.items ?? []))[0];
  if (!entry) return 0;

  const correctionKey = `correction-${order.id}`;
  const previous = await service.entities.CrownEntry.filter(
    { idempotency_key: correctionKey },
    { limit: 1 },
  );
  const already = Array.isArray(previous) ? previous : (previous?.items ?? []);
  if (already.length) return 0;

  const aggregate = await service.entities.CrownEntry.aggregate({
    query: { user_id: order.customer_user_id },
    sum: ["points"],
  });
  const balance = roundPoints(aggregate?.rows?.[0]?.sum_points);
  const amount = roundPoints(Math.min(Number(entry.points) || 0, Math.max(0, balance)));
  if (amount <= 0) return 0;

  await service.entities.CrownEntry.create({
    user_id: order.customer_user_id,
    user_email: order.customer_email || "",
    points: -amount,
    kind: "correction",
    reason: `Commande ${order.reference} annulée ou remboursée`,
    order_id: order.id,
    lot_id: entry.id,
    idempotency_key: correctionKey,
  });

  return amount;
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
    await revokeCrowns(service, order);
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