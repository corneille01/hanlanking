import { courierSearchMoment } from "@/lib/delivery";
import {
  CROWN_CAP,
  CROWN_VALIDITY_DAYS,
  bonusDayMultiplier,
  crownsForOrder,
  eligibleAmountXof,
  formatCochons,
  roundPoints,
} from "@/lib/crowns";
import { notify } from "@/lib/notify.server";
import { recordDeliveryPayout, recordVendorPayout } from "@/lib/payout.server";
import { addDays, allocateLots, availablePoints, buildLots } from "@/lib/crown-lots";
import { costsOf, loadSettings } from "@/lib/crowns.server";

const orderLink = (order) => `/commandes/${order.id}?code=${order.access_code || ""}`;

/**
 * Bonus d'incitation, calculés sur les commandes réellement réglées du client :
 * première commande, fréquence mensuelle. Ils s'ajoutent aux cochons d'achat,
 * dans la limite du plafond du portefeuille.
 */
async function bonusesFor(service, order, settings) {
  const list = [];

  const first = roundPoints(settings.bonus_first_order);
  if (first > 0) {
    const previous = await service.entities.Order.count({
      customer_user_id: order.customer_user_id,
      payment_status: "regle",
      id: { $ne: order.id },
    }).catch(() => 1);
    if (!previous) list.push({ points: first, reason: "bonus première commande" });
  }

  const frequency = roundPoints(settings.bonus_frequency_count);
  const frequencyPoints = roundPoints(settings.bonus_frequency_points);
  if (frequency > 0 && frequencyPoints > 0) {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const recent = await service.entities.Order.count({
      customer_user_id: order.customer_user_id,
      payment_status: "regle",
      created_date: { $gte: since },
    }).catch(() => 0);
    if (recent === frequency) {
      list.push({ points: frequencyPoints, reason: `bonus ${frequency}e commande du mois` });
    }
  }

  return list;
}
/** Solde réellement utilisable : les lots expirés ne comptent pas, même non purgés. */
async function usableBalance(service, userId, settings) {
  const page = await service.entities.CrownEntry.filter(
    { user_id: userId },
    { sort: "-created_date", limit: 300 },
  );
  const entries = Array.isArray(page) ? page : (page?.items ?? []);
  const lots = buildLots(entries, {
    validityDays: Number(settings.validity_days || CROWN_VALIDITY_DAYS),
    expiryEnabled: settings.expiry_enabled !== false,
  });
  return availablePoints(lots);
}

async function grantCrowns(service, order) {
  if (order.payment_environment === "test") return 0;
  if (!order.customer_user_id) return 0;

  // Le professionnel doit avoir accepté de faire gagner des cochons.
  const vendor = await service.entities.Vendor.get(order.vendor_id).catch(() => null);
  if (!vendor || vendor.crown_earn !== true) return 0;

  const settings = await loadSettings(service);
  if (settings.is_active === false) return 0;

  const eligible = eligibleAmountXof(order);
  const base = crownsForOrder(eligible, settings.per_xof);
  if (base <= 0) return 0;

  const key = `order-${order.id}`;
  const existing = await service.entities.CrownEntry.filter(
    { idempotency_key: key },
    { limit: 1 },
  );
  const items = Array.isArray(existing) ? existing : (existing?.items ?? []);
  if (items.length) return 0;

  const validityDays = Number(settings.validity_days || CROWN_VALIDITY_DAYS);
  const multiplier = bonusDayMultiplier(settings, order.paid_at || order.created_date);
  const bonuses = await bonusesFor(service, order, settings);
  const requested = roundPoints(
    base * multiplier + bonuses.reduce((total, bonus) => total + bonus.points, 0),
  );
  if (requested <= 0) return 0;

  // Plafond du portefeuille : au-delà, la commande ne crédite plus rien.
   // Plafond du portefeuille : au-delà, la commande ne crédite plus rien.
  const balance = await usableBalance(service, order.customer_user_id, settings);
  const cap = Number(settings.cap || CROWN_CAP);
  const granted = roundPoints(Math.min(requested, Math.max(0, cap - balance)));
  if (granted <= 0) return 0;

  const details = [`${new Intl.NumberFormat("fr-FR").format(eligible)} FCFA`];
  if (multiplier > 1) details.push(`journée bonus ×${multiplier}`);
  for (const bonus of bonuses) details.push(bonus.reason);

  await service.entities.CrownEntry.create({
    user_id: order.customer_user_id,
    user_email: order.customer_email || "",
    points: granted,
    kind: "acquisition",
    reason: `Commande ${order.reference} — ${order.vendor_name} · ${details.join(" · ")}`,
    order_id: order.id,
    expires_at: addDays(new Date(), validityDays),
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
      { $set: { expires_at: addDays(new Date(), validityDays) } },
    );
  }

  await service.entities.Order.update(order.id, { crowns_earned: granted });

  await notify(service, {
    user_id: order.customer_user_id,
    user_email: order.customer_email,
    kind: "recompense",
    title: `+${formatCochons(granted)} cochon${granted === 1 ? "" : "s"}`,
    body: `Merci pour la commande ${order.reference}. Vos cochons du programme Roi cochon sont crédités et valables ${validityDays} jours.`,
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

  const settings = await loadSettings(service);
  const page = await service.entities.CrownEntry.filter(
    { user_id: order.customer_user_id },
    { sort: "-created_date", limit: 300 },
  );
  const entries = Array.isArray(page) ? page : (page?.items ?? []);
  const source = entries.find((entry) => entry.idempotency_key === `order-${order.id}`);
  if (!source) return 0;

  const lots = buildLots(entries, {
    validityDays: Number(settings.validity_days || CROWN_VALIDITY_DAYS),
    expiryEnabled: settings.expiry_enabled !== false,
  });
  const sourceLot = lots.find((lot) => lot.id === source.id);

  const sum = (list) => list.reduce((total, entry) => total - Number(entry.points), 0);
  const corrections = entries.filter(
    (entry) => entry.kind === "correction" && entry.order_id === order.id,
  );
  // Des cochons déjà expirés sont déjà perdus : on ne les retire pas deux fois.
  const written = sum(
    entries.filter((entry) => entry.kind === "expiration" && entry.lot_id === source.id),
  );
  const pending = sourceLot?.expired ? sourceLot.remaining : 0;
  const due = roundPoints(Number(source.points) - sum(corrections) - written - pending);
  const amount = Math.max(0, Math.min(due, availablePoints(lots)));
  if (!amount) return 0;

  // D'abord le lot de la commande, puis ceux qui expirent le plus tôt.
  const ordered = [...lots].sort((a, b) => (b.id === source.id) - (a.id === source.id));
  const parts = allocateLots(ordered, amount);

  for (let index = 0; index < parts.length; index += 1) {
    await service.entities.CrownEntry.create({
      user_id: order.customer_user_id,
      user_email: order.customer_email || "",
      points: -parts[index].points,
      kind: "correction",
      reason: `Commande ${order.reference} annulée ou remboursée`,
      order_id: order.id,
      lot_id: parts[index].lot_id,
      idempotency_key: `correction-${order.id}-${corrections.length + index}`,
    });
  }

  return amount;
}

/** Effets de bord d'un changement de statut de commande, tous idempotents. */
export async function afterOrderStatusChange(service, order, status) {
  const link = orderLink(order);

  if (status === "en_preparation" && order.mode === "livraison" && !order.courier_search_at) {
    const vendor = await service.entities.Vendor.get(order.vendor_id);
    const searchAt = courierSearchMoment(new Date().toISOString(), vendor.prep_minutes);
    if (searchAt) await service.entities.Order.update(order.id, { courier_search_at: searchAt });
  }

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
    // Le professionnel devient payable une fois la commande sortie de chez lui.
    if (["regle", "partiellement_rembourse"].includes(order.payment_status)) {
      await recordVendorPayout(service, order);
      if (order.mode === "livraison") await recordDeliveryPayout(service, order);
    }
    await grantCrowns(service, order);
  }

  return order;
}

/** Paiement confirmé : notification et programmation de la recherche du livreur. */
export async function afterPaymentConfirmed(service, order) {
  const vendor = await service.entities.Vendor.get(order.vendor_id);
  const professionalNotice = !vendor.is_demo && vendor.owner_email ? await notify(service, {
    user_email: vendor.owner_email, kind: "commande", title: "Nouvelle commande payée",
    body: `Commande ${order.reference} : paiement confirmé. Acceptez la commande avant de la préparer.`,
    action_url: "/pro", dedupe_key: `paid-pro-${order.id}`,
  }) : null;
  if (!professionalNotice) {
    await service.entities.Order.update(order.id, { payment_issue: "Paiement confirmé, mais aucun compte professionnel ne peut recevoir cette commande. L'administration doit traiter cet incident." });
    const admins = await service.entities.User.filter({ role: "admin" });
    for (const admin of admins.slice(0, 20)) await notify(service, {
      user_id: admin.id, user_email: admin.email, kind: "incident", title: "Commande payée sans destinataire professionnel",
      body: `${order.reference} chez ${order.vendor_name} : compte professionnel manquant ou fiche de démonstration.`,
      action_url: `/commandes/${order.id}`, dedupe_key: `paid-unassigned-${order.id}-${admin.id}`,
    });
  }
  await notify(service, {
    user_id: order.customer_user_id,
    user_email: order.customer_email,
    kind: "paiement",
    title: "Paiement confirmé",
    body: `Commande ${order.reference} réglée. En attente de l'acceptation par ${order.vendor_name}.`,
    action_url: orderLink(order),
    dedupe_key: `paid-${order.id}`,
  });

  return order;
  }