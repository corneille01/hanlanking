import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { toCsv } from "@/lib/csv";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
const rowsOf = (result) => result?.rows || [];

const PAID = ["regle", "partiellement_rembourse"];
const CANCELLED = ["annulee", "remboursee"];
const DONE = ["livree", "remise"];
const ACTIVE = [
  "en_attente_paiement",
  "paiement_en_cours",
  "payee",
  "en_preparation",
  "prete",
  "livreur_recherche",
  "livreur_attribue",
  "en_recuperation",
  "en_livraison",
  "en_attente",
  "acceptee",
];

const within = (iso, from, to) => {
  if (!iso) return false;
  if (from && iso < from) return false;
  if (to && iso > to) return false;
  return true;
};

const refuse = (message, status = 403) => Object.assign(new Error(message), { status });

function assertAdmin(context) {
  if (context.user?.role !== "admin") {
    throw refuse("Action réservée à l'administration.");
  }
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

const bucketLabel = (iso, unit) => {
  const value = String(iso || "");
  if (!value) return "";
  if (unit === "year") return value.slice(0, 4);
  if (unit === "month") return `${MONTHS[Number(value.slice(5, 7)) - 1] || ""} ${value.slice(2, 4)}`;
  if (unit === "week") return `sem. ${value.slice(8, 10)}/${value.slice(5, 7)}`;
  return `${value.slice(8, 10)}/${value.slice(5, 7)}`;
};

/**
 * Vision globale de la plateforme sur une période. Les montants sont
 * strictement séparés : ce qui est commandé n'est pas ce qui est encaissé.
 */
export const getAdminStats = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z.object({
      from: z.string().max(40).optional(),
      to: z.string().max(40).optional(),
      granularite: z.enum(["day", "week", "month", "year"]).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const service = context.getBase44().asServiceRole;
    const bounds = {};
    if (data.from) bounds.$gte = data.from;
    if (data.to) bounds.$lte = data.to;
    const period = Object.keys(bounds).length ? { created_date: bounds } : {};
    const granularity = data.granularite || "month";
    const bucketUnit = granularity === "year" ? "month" : granularity;

    const [
      statusPage,
      payPage,
      bucketPage,
      allTotals,
      vendorsPage,
      usersPage,
      reviewsPage,
      crownsPage,
      attemptsPage,
      payoutsPage,
      activeVendorsPage,
    ] = await Promise.all([
      service.entities.Order.aggregate({ query: period, groupBy: "status", sum: ["total_xof"] }),
      service.entities.Order.aggregate({
        query: period,
        groupBy: "payment_status",
        sum: ["total_xof", "payment_refunded_amount"],
      }),
      service.entities.Order.aggregate({
        query: period,
        dateBucket: { field: "created_date", unit: bucketUnit },
        sum: ["total_xof"],
      }),
      service.entities.Order.aggregate({
        query: {},
        sum: ["total_xof", "payment_refunded_amount"],
      }),
      service.entities.Vendor.filter({}, { limit: 400 }),
      service.entities.User.list("-created_date", 500),
      service.entities.Review.filter({ published: true }, { limit: 300 }),
      service.entities.CrownEntry.aggregate({ query: {}, groupBy: "kind", sum: ["points"] }),
      service.entities.PaymentAttempt.aggregate({ query: period, groupBy: "provider" }),
      service.entities.Payout.aggregate({
        query: period,
        groupBy: "status",
        sum: ["amount_xof", "commission_xof"],
      }),
      service.entities.Order.aggregate({
        query: { ...period, payment_status: { $in: PAID } },
        groupBy: "vendor_id",
      }),
    ]);

    const statusRows = rowsOf(statusPage);
    const countOf = (list) =>
      statusRows.reduce((sum, row) => sum + (list.includes(row.status) ? row.count : 0), 0);
    const amountOf = (list) =>
      statusRows.reduce(
        (sum, row) => sum + (list.includes(row.status) ? Number(row.sum_total_xof || 0) : 0),
        0,
      );

    const payRows = rowsOf(payPage);
    const paySum = (list, field) =>
      payRows.reduce(
        (sum, row) => sum + (list.includes(row.payment_status) ? Number(row[field] || 0) : 0),
        0,
      );

    const vendors = listOf(vendorsPage);
    const users = listOf(usersPage).filter((user) => user.role !== "admin");
    const reviews = listOf(reviewsPage);

    const payoutsRows = rowsOf(payoutsPage);
    const payoutSum = (statuses, field) =>
      payoutsRows.reduce(
        (sum, row) => sum + (statuses.includes(row.status) ? Number(row[field] || 0) : 0),
        0,
      );

    const crownRows = rowsOf(crownsPage);
    const crownOf = (kind) =>
      Math.round(
        Math.abs(
          crownRows
            .filter((row) => row.kind === kind)
            .reduce((sum, row) => sum + Number(row.sum_points || 0), 0),
        ),
      );

    const attempts = rowsOf(attemptsPage);

    // Évolution : les tranches annuelles sont reconstruites depuis les mois.
    const series = (() => {
      const map = new Map();
      for (const row of rowsOf(bucketPage)) {
        const label = bucketLabel(row.created_date, bucketUnit);
        if (!label) continue;
        const key = granularity === "year" ? label : String(row.created_date);
        const entry = map.get(key) || { label, orders: 0, revenue_xof: 0 };
        entry.orders += row.count || 0;
        entry.revenue_xof += Number(row.sum_total_xof || 0);
        map.set(key, entry);
      }
      return [...map.values()];
    })();

    return {
      money: {
        // Montant des commandes : ce que les clients ont commandé, annulées exclues.
        orders_xof: amountOf(statusRows.map((row) => row.status).filter((s) => !CANCELLED.includes(s))),
        // Encaissé : uniquement les paiements confirmés, remboursements déduits.
        paid_xof:
          paySum(PAID, "sum_total_xof") - paySum(PAID, "sum_payment_refunded_amount"),
        refunds_xof: paySum(PAID, "sum_payment_refunded_amount"),
        pending_xof: paySum(["a_regler", "en_cours"], "sum_total_xof"),
        failed: payRows
          .filter((row) => row.payment_status === "echoue")
          .reduce((sum, row) => sum + (row.count || 0), 0),
        payouts_xof: payoutSum(["envoye"], "sum_amount_xof"),
        payouts_pending_xof: payoutSum(["a_reverser", "telephone_manquant"], "sum_amount_xof"),
        commission_xof: payoutSum(["envoye", "a_reverser"], "sum_commission_xof"),
        all_orders_xof: Number(allTotals?.rows?.[0]?.sum_total_xof || 0),
        all_paid_xof:
          Number(allTotals?.rows?.[0]?.sum_total_xof || 0) -
          Number(allTotals?.rows?.[0]?.sum_payment_refunded_amount || 0),
      },
      orders: {
        total: statusRows.reduce((sum, row) => sum + (row.count || 0), 0),
        active: countOf(ACTIVE),
        done: countOf(DONE),
        cancelled: countOf(CANCELLED),
      },
      people: {
        clients: users.length,
        new_clients: users.filter((user) => within(user.created_date, data.from, data.to)).length,
        vendors: vendors.length,
        new_vendors: vendors.filter((vendor) => within(vendor.created_date, data.from, data.to))
          .length,
        open_vendors: vendors.filter((vendor) => vendor.is_open).length,
        closed_vendors: vendors.filter((vendor) => !vendor.is_open).length,
        published_vendors: vendors.filter((vendor) => vendor.status === "publie").length,
        active_vendors: rowsOf(activeVendorsPage).length,
      },
      payments: {
        stripe: attempts.find((row) => row.provider === "stripe")?.count || 0,
        kkiapay: attempts.find((row) => row.provider === "kkiapay")?.count || 0,
      },
      reviews: {
        count: reviews.length,
        average: reviews.length
          ? Math.round(
              (reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) /
                reviews.length) *
                10,
            ) / 10
          : 0,
      },
      crowns: { earned: crownOf("acquisition"), used: crownOf("utilisation") },
      series,
      granularity,
    };
  });

const CATEGORIES = ["commandes", "professionnels", "clients", "avis", "couronnes"];

/**
 * Export global réservé aux administrateurs. Chaque catégorie est un fichier
 * distinct, et l'opération est inscrite au journal d'audit.
 */
export const exportAdminData = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      from: z.string().max(40).optional(),
      to: z.string().max(40).optional(),
      categories: z.array(z.enum(CATEGORIES)).min(1).max(5),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const service = context.getBase44().asServiceRole;
    const files = [];
    const stamp = `${(data.from || "debut").slice(0, 10)}_${(data.to || "aujourdhui").slice(0, 10)}`;

    if (data.categories.includes("commandes")) {
      const page = await service.entities.Order.filter({}, { sort: "-created_date", limit: 500 });
      const rows = listOf(page)
        .filter((order) => within(order.created_date, data.from, data.to))
        .map((order) => ({
          Reference: order.reference,
          Date: String(order.created_date || "").slice(0, 10),
          Etablissement: order.vendor_name,
          Mode: order.mode,
          Statut: order.status,
          Paiement: order.payment_status,
          Prestataire: order.payment_provider || "",
          "Total FCFA": Number(order.total_xof || 0),
          "Rembourse FCFA": Number(order.payment_refunded_amount || 0),
        }));
      if (rows.length) files.push({ filename: `hanlan-commandes-${stamp}.csv`, csv: toCsv(rows) });
    }

    if (data.categories.includes("professionnels")) {
      const page = await service.entities.Vendor.filter({}, { limit: 400 });
      const rows = listOf(page).map((vendor) => ({
        Nom: vendor.name,
        Commune: vendor.commune || "",
        Statut: vendor.status,
        "Prend des commandes": vendor.is_open ? "oui" : "non",
        Verifie: vendor.verified ? "oui" : "non",
        Cree: String(vendor.created_date || "").slice(0, 10),
      }));
      if (rows.length) {
        files.push({ filename: `hanlan-professionnels-${stamp}.csv`, csv: toCsv(rows) });
      }
    }

    if (data.categories.includes("clients")) {
      const page = await service.entities.User.list("-created_date", 500);
      // Aucune donnée sensible : ni mot de passe, ni jeton, ni adresse IP.
      const rows = listOf(page)
        .filter((user) => user.role !== "admin")
        .filter((user) => within(user.created_date, data.from, data.to))
        .map((user) => ({
          Email: user.email,
          Nom: user.full_name || "",
          Inscription: String(user.created_date || "").slice(0, 10),
        }));
      if (rows.length) files.push({ filename: `hanlan-clients-${stamp}.csv`, csv: toCsv(rows) });
    }

    if (data.categories.includes("avis")) {
      const page = await service.entities.Review.filter({}, { limit: 300 });
      const rows = listOf(page)
        .filter((review) => within(review.created_date, data.from, data.to))
        .map((review) => ({
          Date: String(review.created_date || "").slice(0, 10),
          Etablissement: review.vendor_slug || review.vendor_id,
          Note: Number(review.rating || 0),
          Commentaire: review.comment || "",
          Publie: review.published === false ? "non" : "oui",
        }));
      if (rows.length) files.push({ filename: `hanlan-avis-${stamp}.csv`, csv: toCsv(rows) });
    }

    if (data.categories.includes("couronnes")) {
      const page = await service.entities.CrownEntry.filter({}, { limit: 500 });
      const rows = listOf(page)
        .filter((entry) => within(entry.created_date, data.from, data.to))
        .map((entry) => ({
          Date: String(entry.created_date || "").slice(0, 10),
          Type: entry.kind,
          Cochons: Number(entry.points || 0),
          Motif: entry.reason || "",
        }));
      if (rows.length) files.push({ filename: `hanlan-couronnes-${stamp}.csv`, csv: toCsv(rows) });
    }

    if (!files.length) {
      throw refuse("Aucune donnée sur cette période : rien à exporter.", 404);
    }

    // Tracé : qui a exporté quoi, sur quelle période.
    await service.entities.AdminAuditLog.create({
      actor_id: context.user.id,
      actor_email: context.user.email,
      action: "export_admin",
      detail: `Export ${data.categories.join(", ")} du ${(data.from || "début").slice(0, 10)} au ${(data.to || "aujourd'hui").slice(0, 10)} (${files.length} fichier(s))`,
    });

    return { files };
  });