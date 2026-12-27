import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { toCsv } from "@/lib/csv";
import { previousPeriod } from "@/lib/period";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
const refuse = (message, status = 403) => Object.assign(new Error(message), { status });

const PAID = ["regle", "partiellement_rembourse"];
const DONE = ["livree", "remise"];
const CANCELLED = ["annulee", "remboursee"];
const PENDING = ["en_attente_paiement", "paiement_en_cours", "en_attente"];
const ACCEPTED = ["acceptee", "payee"];
const PREPARING = [
  "en_preparation",
  "prete",
  "livreur_recherche",
  "livreur_attribue",
  "en_recuperation",
  "en_livraison",
];

const within = (iso, from, to) => {
  if (!iso) return false;
  if (from && iso < from) return false;
  if (to && iso > to) return false;
  return true;
};

/** Chiffre d'affaires réel : seules les commandes payées comptent. */
const netOf = (order) =>
  PAID.includes(order.payment_status) && !CANCELLED.includes(order.status)
    ? Math.max(
        0,
        Number(order.total_xof || 0) - Number(order.payment_refunded_amount || 0),
      )
    : 0;

function summarise(orders) {
  const paid = orders.filter(
    (order) => PAID.includes(order.payment_status) && !CANCELLED.includes(order.status),
  );
  const revenue = paid.reduce((sum, order) => sum + netOf(order), 0);
  const countOf = (statuses) =>
    orders.reduce((sum, order) => sum + (statuses.includes(order.status) ? 1 : 0), 0);
  return {
    orders: orders.length,
    pending: countOf(PENDING),
    accepted: countOf(ACCEPTED),
    preparing: countOf(PREPARING),
    done: countOf(DONE),
    cancelled: countOf(CANCELLED),
    sales: paid.length,
    revenue_xof: revenue,
    average_xof: paid.length ? Math.round(revenue / paid.length) : 0,
  };
}

const MONTHS = [
  "janv.",
  "févr.",
  "mars",
  "avr.",
  "mai",
  "juin",
  "juil.",
  "août",
  "sept.",
  "oct.",
  "nov.",
  "déc.",
];

const clientKey = (order) =>
  order.customer_user_id || order.customer_phone || order.customer_email || "";

/**
 * Statistiques d'un point de vente, ou de tous les points de vente du compte.
 * Aucune donnée d'un autre propriétaire n'est jamais lue : la liste des
 * établissements est d'abord restreinte au compte connecté.
 */
export const getProStats = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z.object({
      vendor_id: z.string().max(80).optional(),
      from: z.string().max(40).optional(),
      to: z.string().max(40).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendorPage = await service.entities.Vendor.filter(
      { owner_email: context.user.email },
      { sort: "-created_date", limit: 50 },
    );
    const vendors = listOf(vendorPage);
    if (!vendors.length) return { vendors: [], scope: null, empty: true };

    const chosen = data.vendor_id
      ? vendors.find((vendor) => vendor.id === data.vendor_id)
      : null;
    if (data.vendor_id && !chosen) {
      throw Object.assign(
        new Error("Ce point de vente n'est pas rattaché à votre compte."),
        { status: 403 },
      );
    }
    const scope = chosen ? [chosen] : vendors;
    const ids = scope.map((vendor) => vendor.id);

    const [ordersPage, reviewsPage, offersPage, claimsPage] = await Promise.all([
      service.entities.Order.filter(
        { vendor_id: { $in: ids } },
        { sort: "-created_date", limit: 400 },
      ),
      service.entities.Review.filter({ vendor_id: { $in: ids } }, { limit: 200 }),
      service.entities.CrownOffer.filter({ vendor_id: { $in: ids } }, { limit: 100 }),
      service.entities.CrownClaim.filter({ vendor_id: { $in: ids } }, { limit: 200 }),
    ]);

    const allOrders = listOf(ordersPage);
    const from = data.from || null;
    const to = data.to || null;
    const current = allOrders.filter((order) => within(order.created_date, from, to));
    const previous = from && to ? previousPeriod({ from, to }) : { from: null, to: null };
    const before = allOrders.filter((order) =>
      within(order.created_date, previous.from, previous.to),
    );

    // Produits et accompagnements : comptés sur les commandes réellement payées.
    const paid = current.filter(
      (order) => PAID.includes(order.payment_status) && !CANCELLED.includes(order.status),
    );
    const products = new Map();
    const sides = new Map();
    const bump = (map, name, qty, amount) => {
      if (!name) return;
      const entry = map.get(name) || { name, qty: 0, amount_xof: 0 };
      entry.qty += Number(qty) || 0;
      entry.amount_xof += Number(amount) || 0;
      map.set(name, entry);
    };
    for (const order of paid) {
      const menu = order.menu || {};
      if (Number(menu.hanlan_xof) > 0) bump(products, "HANLAN", 1, menu.hanlan_xof);
      if (Number(menu.kpete_xof) > 0) bump(products, "Kpèté", 1, menu.kpete_xof);
      if (Number(menu.kpetessin_xof) > 0) bump(products, "Kpètessin", 1, menu.kpetessin_xof);
      for (const item of menu.accompagnements || []) {
        bump(products, item.name, item.qty, item.line_xof);
        bump(sides, item.name, item.qty, item.line_xof);
      }
      for (const item of menu.boissons || []) bump(products, item.name, item.qty, item.line_xof);
    }
    const top = (map) =>
      [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 6);

    // Clients : premier achat dans la période = nouveau client.
    const firstSeen = new Map();
    for (const order of [...allOrders].reverse()) {
      const key = clientKey(order);
      if (key && !firstSeen.has(key)) firstSeen.set(key, order.created_date);
    }
    const periodClients = new Set(current.map(clientKey).filter(Boolean));
    const newClients = [...periodClients].filter((key) =>
      within(firstSeen.get(key), from, to),
    ).length;

    // Évolution du chiffre d'affaires, mois par mois.
    const revenueByMonth = new Map();
    for (const order of paid) {
      const iso = String(order.created_date || "");
      const key = iso.slice(0, 7);
      if (!key) continue;
      revenueByMonth.set(key, (revenueByMonth.get(key) || 0) + netOf(order));
    }
    const monthly = [...revenueByMonth.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([key, value]) => ({
        key,
        label: `${MONTHS[Number(key.slice(5, 7)) - 1] || ""} ${key.slice(2, 4)}`,
        revenue_xof: value,
      }));

    // Avis : note moyenne et évolution mensuelle.
    const reviews = listOf(reviewsPage).filter((review) => review.published !== false);
    const reviewMonths = new Map();
    for (const review of reviews) {
      const iso = String(review.created_date || "");
      const key = iso.slice(0, 7);
      if (!key) continue;
      const entry = reviewMonths.get(key) || { total: 0, count: 0 };
      entry.total += Number(review.rating) || 0;
      entry.count += 1;
      reviewMonths.set(key, entry);
    }
    const reviewAverage = reviews.length
      ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length
      : 0;

    // Comparaison entre établissements du même propriétaire.
    const byVendor = scope.map((vendor) => {
      const orders = current.filter((order) => order.vendor_id === vendor.id);
      const stats = summarise(orders);
      return {
        id: vendor.id,
        name: vendor.name,
        orders: stats.orders,
        revenue_xof: stats.revenue_xof,
        average_xof: stats.average_xof,
      };
    });

    const offers = listOf(offersPage);
    const claims = listOf(claimsPage);
    const crowns = {
      offered: offers.filter((offer) => offer.is_active !== false).length,
      quota: offers.reduce((sum, offer) => sum + Number(offer.quantity_total || 0), 0),
      used: claims.filter((claim) => claim.status === "remise").length,
      claimed: claims.length,
    };

    return {
      vendors: vendors.map((vendor) => ({ id: vendor.id, name: vendor.name })),
      scope: chosen ? chosen.id : null,
      scopeName: chosen ? chosen.name : "Tous mes établissements",
      current: summarise(current),
      previous: summarise(before),
      allTime: summarise(allOrders),
      topProducts: top(products),
      topSides: top(sides),
      monthly,
      customers: {
        total: periodClients.size,
        new: newClients,
        returning: Math.max(0, periodClients.size - newClients),
      },
      reviews: {
        count: reviews.length,
        average: Math.round(reviewAverage * 10) / 10,
        monthly: [...reviewMonths.entries()]
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([key, value]) => ({
            key,
            label: `${MONTHS[Number(key.slice(5, 7)) - 1] || ""} ${key.slice(2, 4)}`,
            average: Math.round((value.total / value.count) * 10) / 10,
            count: value.count,
          })),
      },
      byVendor,
      crowns,
      empty: false,
    };
  });

/**
 * Exports du professionnel : commandes, produits vendus, avis et indicateurs.
 * Toujours restreints aux points de vente du compte connecté.
 */
export const exportProData = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      vendor_id: z.string().max(80).optional(),
      from: z.string().max(40).optional(),
      to: z.string().max(40).optional(),
      kind: z.enum(["commandes", "produits", "avis", "statistiques"]),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendorPage = await service.entities.Vendor.filter(
      { owner_email: context.user.email },
      { limit: 50 },
    );
    const vendors = listOf(vendorPage);
    const scope = data.vendor_id
      ? vendors.filter((vendor) => vendor.id === data.vendor_id)
      : vendors;
    if (!scope.length) throw refuse("Aucun point de vente à exporter.");
    const ids = scope.map((vendor) => vendor.id);
    const stamp = `${(data.from || "debut").slice(0, 10)}_${(data.to || "aujourdhui").slice(0, 10)}`;

    if (data.kind === "avis") {
      const page = await service.entities.Review.filter({ vendor_id: { $in: ids } }, { limit: 300 });
      const rows = listOf(page)
        .filter((review) => within(review.created_date, data.from || null, data.to || null))
        .map((review) => ({
          Date: String(review.created_date || "").slice(0, 10),
          Note: Number(review.rating || 0),
          Commentaire: review.comment || "",
          Publie: review.published === false ? "non" : "oui",
        }));
      if (!rows.length) throw refuse("Aucun avis sur cette période.", 404);
      return { files: [{ filename: `hanlan-avis-${stamp}.csv`, csv: toCsv(rows) }] };
    }

    const page = await service.entities.Order.filter(
      { vendor_id: { $in: ids } },
      { sort: "-created_date", limit: 500 },
    );
    const orders = listOf(page).filter((order) =>
      within(order.created_date, data.from || null, data.to || null),
    );

    if (data.kind === "commandes") {
      const rows = orders.map((order) => ({
        Reference: order.reference,
        Date: String(order.created_date || "").slice(0, 10),
        Etablissement: order.vendor_name,
        Client: order.customer_name,
        Mode: order.mode,
        Statut: order.status,
        Paiement: order.payment_status,
        "Total FCFA": Number(order.total_xof || 0),
        "Rembourse FCFA": Number(order.payment_refunded_amount || 0),
      }));
      if (!rows.length) throw refuse("Aucune commande sur cette période.", 404);
      return { files: [{ filename: `hanlan-commandes-${stamp}.csv`, csv: toCsv(rows) }] };
    }

    const paid = orders.filter(
      (order) => PAID.includes(order.payment_status) && !CANCELLED.includes(order.status),
    );

    if (data.kind === "produits") {
      const tally = new Map();
      const bump = (name, qty, amount) => {
        if (!name) return;
        const entry = tally.get(name) || { Produit: name, Quantite: 0, "Montant FCFA": 0 };
        entry.Quantite += Number(qty) || 0;
        entry["Montant FCFA"] += Number(amount) || 0;
        tally.set(name, entry);
      };
      for (const order of paid) {
        const menu = order.menu || {};
        if (Number(menu.hanlan_xof) > 0) bump("HANLAN", 1, menu.hanlan_xof);
        if (Number(menu.kpete_xof) > 0) bump("Kpèté", 1, menu.kpete_xof);
        if (Number(menu.kpetessin_xof) > 0) bump("Kpètessin", 1, menu.kpetessin_xof);
        for (const item of menu.accompagnements || []) bump(item.name, item.qty, item.line_xof);
        for (const item of menu.boissons || []) bump(item.name, item.qty, item.line_xof);
      }
      const rows = [...tally.values()].sort((a, b) => b.Quantite - a.Quantite);
      if (!rows.length) throw refuse("Aucune vente payée sur cette période.", 404);
      return { files: [{ filename: `hanlan-produits-${stamp}.csv`, csv: toCsv(rows) }] };
    }

    // Statistiques : une ligne par établissement, plus la ligne cumulée.
    const rows = scope.map((vendor) => {
      const own = orders.filter((order) => order.vendor_id === vendor.id);
      const stats = summarise(own);
      return {
        Etablissement: vendor.name,
        Commandes: stats.orders,
        Ventes: stats.sales,
        "Chiffre d'affaires FCFA": stats.revenue_xof,
        "Panier moyen FCFA": stats.average_xof,
        "En attente": stats.pending,
        Terminees: stats.done,
        Annulees: stats.cancelled,
      };
    });
    if (scope.length > 1) {
      const all = summarise(orders);
      rows.push({
        Etablissement: "Tous mes établissements",
        Commandes: all.orders,
        Ventes: all.sales,
        "Chiffre d'affaires FCFA": all.revenue_xof,
        "Panier moyen FCFA": all.average_xof,
        "En attente": all.pending,
        Terminees: all.done,
        Annulees: all.cancelled,
      });
    }
    return { files: [{ filename: `hanlan-statistiques-${stamp}.csv`, csv: toCsv(rows) }] };
  });

/** Export CSV des commandes du compte, limité à ses propres points de vente. */
export const exportProOrders = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      vendor_id: z.string().max(80).optional(),
      from: z.string().max(40).optional(),
      to: z.string().max(40).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendorPage = await service.entities.Vendor.filter(
      { owner_email: context.user.email },
      { limit: 50 },
    );
    const vendors = listOf(vendorPage);
    const scope = data.vendor_id
      ? vendors.filter((vendor) => vendor.id === data.vendor_id)
      : vendors;
    if (!scope.length) {
      throw Object.assign(new Error("Aucun point de vente à exporter."), { status: 403 });
    }
    const page = await service.entities.Order.filter(
      { vendor_id: { $in: scope.map((vendor) => vendor.id) } },
      { sort: "-created_date", limit: 500 },
    );
    const rows = listOf(page)
      .filter((order) => within(order.created_date, data.from || null, data.to || null))
      .map((order) => ({
        Reference: order.reference,
        Date: String(order.created_date || "").slice(0, 10),
        Etablissement: order.vendor_name,
        Client: order.customer_name,
        Mode: order.mode === "retrait" ? "Retrait" : "Livraison",
        Statut: order.status,
        Paiement: order.payment_status,
        Prestataire: order.payment_provider || "",
        "Total FCFA": Number(order.total_xof || 0),
        "Rembourse FCFA": Number(order.payment_refunded_amount || 0),
      }));
    if (!rows.length) {
      throw Object.assign(
        new Error("Aucune commande sur cette période : rien à exporter."),
        { status: 404 },
      );
    }
    return {
      filename: `hanlan-commandes-${(data.from || "debut").slice(0, 10)}-${(data.to || "aujourdhui").slice(0, 10)}.csv`,
      csv: toCsv(rows),
      rows: rows.length,
    };
  });