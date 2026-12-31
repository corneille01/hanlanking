import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { toCsv } from "@/lib/csv";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
const rowsOf = (result) => result?.rows || [];

/**
 * Barème du Roi cochon : une boisson locale, une portion d'akassa et une boule
 * de piron, aux coûts fixés dans les réglages du programme. Ce sont les seules
 * récompenses du programme, jamais des remises en argent.
 */
function rewardCatalog(settings, balance) {
  const cost = (value, fallback) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : fallback;
  };
  return [
    { key: "boisson", name: "Boisson locale", cost: cost(settings.cost_boisson, 5) },
    { key: "akassa", name: "Portion d'akassa", cost: cost(settings.cost_akassa, 8) },
    { key: "piron", name: "Boule de piron", cost: cost(settings.cost_piron, 10) },
  ].map((item) => ({
    id: item.key,
    name: item.name,
    cost: item.cost,
    missing: Math.max(0, item.cost - Number(balance || 0)),
  }));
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

const PENDING_STATUSES = [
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
const DONE_STATUSES = ["livree", "remise"];
const CANCELLED_STATUSES = ["annulee", "remboursee"];

const netOf = (totals) =>
  Number(totals?.sum_total_xof || 0) - Number(totals?.sum_payment_refunded_amount || 0);

/**
 * Tableau de bord du client : tous les chiffres sont calculés à partir des
 * commandes réellement enregistrées pour son compte. Les filtres de dates
 * portent sur la date de création de la commande.
 */
export const getCustomerDashboard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z.object({
      from: z.string().max(40).optional(),
      to: z.string().max(40).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const mine = { customer_user_id: context.user.id };
    const bounds = {};
    if (data.from) bounds.$gte = data.from;
    if (data.to) bounds.$lte = data.to;
    const periodQuery = Object.keys(bounds).length ? { ...mine, created_date: bounds } : mine;

    // Seul l'argent réellement encaissé compte : une commande « à régler » n'est
    // pas une dépense.
    const paid = {
      payment_status: { $in: ["regle", "partiellement_rembourse", "rembourse"] },
    };

    const [
      allTotals,
      periodTotals,
      statusPage,
      vendorPage,
      monthPage,
      crownKinds,
      rewardsPage,
      ordersPage,
    ] = await Promise.all([
      service.entities.Order.aggregate({
        query: { ...mine, ...paid },
        sum: ["total_xof", "payment_refunded_amount"],
      }),
      service.entities.Order.aggregate({
        query: { ...periodQuery, ...paid },
        sum: ["total_xof", "payment_refunded_amount"],
      }),
      service.entities.Order.aggregate({ query: periodQuery, groupBy: "status" }),
      service.entities.Order.aggregate({
        query: { ...periodQuery, ...paid },
        groupBy: "vendor_name",
        sum: ["total_xof"],
      }),
      service.entities.Order.aggregate({
        query: { ...periodQuery, ...paid },
        dateBucket: { field: "created_date", unit: "month" },
        sum: ["total_xof"],
      }),
      service.entities.CrownEntry.aggregate({
        query: { user_id: context.user.id },
        groupBy: "kind",
        sum: ["points"],
      }),
      service.entities.CrownSetting.filter({ key: "programme" }, { limit: 1 }),
      service.entities.Order.filter(periodQuery, { sort: "-created_date", limit: 60 }),
    ]);

    const statusRows = rowsOf(statusPage);
    const countOf = (statuses) =>
      statusRows.reduce((sum, row) => sum + (statuses.includes(row.status) ? row.count : 0), 0);

    const crownRows = rowsOf(crownKinds);
    const crownTotal = crownRows.reduce((sum, row) => sum + Number(row.sum_points || 0), 0);
    const crowns = {
      balance: Math.max(0, Math.round(crownTotal)),
      earned: Math.round(
        crownRows
          .filter((row) => row.kind === "acquisition")
          .reduce((sum, row) => sum + Number(row.sum_points || 0), 0),
      ),
      used: Math.round(
        Math.abs(
          crownRows
            .filter((row) => row.kind === "utilisation")
            .reduce((sum, row) => sum + Number(row.sum_points || 0), 0),
        ),
      ),
      expired: Math.round(
        Math.abs(
          crownRows
            .filter((row) => row.kind === "expiration")
            .reduce((sum, row) => sum + Number(row.sum_points || 0), 0),
        ),
      ),
    };

    const orders = listOf(ordersPage);
    const settings = listOf(rewardsPage)[0] || {};

    return {
      period: { from: data.from || "", to: data.to || "" },
      counts: {
        total: statusRows.reduce((sum, row) => sum + row.count, 0),
        pending: countOf(PENDING_STATUSES),
        done: countOf(DONE_STATUSES),
        cancelled: countOf(CANCELLED_STATUSES),
      },
      allTime: {
        orders: allTotals?.rows?.[0]?.count || 0,
        spent_xof: netOf(allTotals?.rows?.[0]),
      },
      range: {
        orders: periodTotals?.rows?.[0]?.count || 0,
        spent_xof: netOf(periodTotals?.rows?.[0]),
        refunded_xof: Number(periodTotals?.rows?.[0]?.sum_payment_refunded_amount || 0),
      },
      byVendor: rowsOf(vendorPage)
        .map((row) => ({
          name: row.vendor_name || "Professionnel",
          orders: row.count || 0,
          spent_xof: Number(row.sum_total_xof || 0),
        }))
        .sort((a, b) => b.spent_xof - a.spent_xof)
        .slice(0, 8),
      monthly: rowsOf(monthPage)
        .map((row) => {
          const iso = String(row.created_date || "");
          const month = Number(iso.slice(5, 7));
          return {
            key: iso.slice(0, 7),
            label: `${MONTHS[month - 1] || ""} ${iso.slice(2, 4)}`,
            orders: row.count || 0,
            spent_xof: Number(row.sum_total_xof || 0),
          };
        })
        .filter((row) => row.key)
        .sort((a, b) => a.key.localeCompare(b.key)),
      crowns: {
        ...crowns,
        // Barème réel du Roi cochon : une boisson locale, une portion d'akassa
        // ou une boule de piron, aux coûts fixés dans les réglages du programme.
        next: rewardCatalog(settings, crowns.balance).filter((reward) => reward.missing > 0),
      },
      orders: orders.map((order) => ({
        id: order.id,
        reference: order.reference,
        access_code: order.access_code || "",
        created_date: order.created_date,
        paid_at: order.paid_at || "",
        refunded_at: order.refunded_at || "",
        vendor_name: order.vendor_name || "",
        status: order.status,
        payment_status: order.payment_status,
        payment_provider: order.payment_provider || "",
        total_xof: Number(order.total_xof || 0),
        refunded_xof: Number(order.payment_refunded_amount || 0),
        mode: order.mode,
        crowns_earned: Number(order.crowns_earned || 0),
      })),
    };
  });

/**
 * Export CSV de l'historique personnel. Le compte ne peut exporter que ses
 * propres commandes : la requête est bornée à son identifiant.
 */
export const exportMyOrders = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      from: z.string().max(40).optional(),
      to: z.string().max(40).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const page = await service.entities.Order.filter(
      { customer_user_id: context.user.id },
      { sort: "-created_date", limit: 500 },
    );
    const rows = listOf(page)
      .filter(
        (order) =>
          (!data.from || order.created_date >= data.from) &&
          (!data.to || order.created_date <= data.to),
      )
      .map((order) => ({
        Reference: order.reference,
        Date: String(order.created_date || "").slice(0, 10),
        Etablissement: order.vendor_name,
        Mode: order.mode === "retrait" ? "Retrait" : "Livraison",
        Statut: order.status,
        Paiement: order.payment_status,
        "Total FCFA": Number(order.total_xof || 0),
        "Rembourse FCFA": Number(order.payment_refunded_amount || 0),
        "Cochons gagnes": Number(order.crowns_earned || 0),
      }));
    if (!rows.length) {
      throw Object.assign(
        new Error("Aucune commande sur cette période : rien à exporter."),
        { status: 404 },
      );
    }
    return {
      filename: `hanlan-mes-commandes-${(data.from || "debut").slice(0, 10)}-${(data.to || "aujourdhui").slice(0, 10)}.csv`,
      csv: toCsv(rows),
      rows: rows.length,
    };
  });