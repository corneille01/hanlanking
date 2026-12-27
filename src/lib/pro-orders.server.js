import { paymentItems } from "@/lib/payment-lock.server";

/**
 * Résultats cumulés de tous les points de vente du compte. Rien n'est renvoyé
 * pour un professionnel qui n'en gère qu'un seul : ses chiffres sont déjà
 * ceux de sa fiche.
 */
export async function loadProTotals(service, vendors) {
  if (!vendors || vendors.length < 2) return null;
  const ids = vendors.map((vendor) => vendor.id);
  const paidQuery = {
    vendor_id: { $in: ids },
    payment_status: { $in: ["regle", "partiellement_rembourse"] },
  };
  const [totalsPage, statusPage, awaitingPayment] = await Promise.all([
    service.entities.Order.aggregate({
      query: paidQuery,
      sum: ["total_xof", "payment_refunded_amount"],
    }),
    service.entities.Order.aggregate({ query: paidQuery, groupBy: "status" }),
    service.entities.Order.count({
      vendor_id: { $in: ids },
      payment_status: { $in: ["a_regler", "en_cours"] },
      status: { $nin: ["annulee", "remboursee"] },
    }),
  ]);
  const rows = statusPage.rows || [];
  const countStatuses = (statuses) =>
    rows.reduce((sum, row) => sum + (statuses.includes(row.status) ? row.count : 0), 0);
  const totals = totalsPage.rows?.[0] || {};
  return {
    vendors: vendors.length,
    paid: totals.count || 0,
    revenue_xof:
      (totals.sum_total_xof || 0) - (totals.sum_payment_refunded_amount || 0),
    awaitingPayment,
    toPrepare: countStatuses(["en_attente", "payee", "acceptee", "en_preparation"]),
    ready: countStatuses(["prete"]),
  };
}

export async function loadProOrders(service, vendor) {
  const paidQuery = { vendor_id: vendor.id, payment_status: { $in: ["regle", "partiellement_rembourse"] } };
  const [products, orders, totalsPage, statusPage, awaitingPayment] = await Promise.all([
    service.entities.Product.filter({ vendor_id: vendor.id }, { sort: "position", limit: 120 }),
    service.entities.Order.filter(paidQuery, { sort: "-created_date", limit: 40 }),
    service.entities.Order.aggregate({ query: paidQuery, sum: ["total_xof", "payment_refunded_amount"] }),
    service.entities.Order.aggregate({ query: paidQuery, groupBy: "status" }),
    service.entities.Order.count({ vendor_id: vendor.id, payment_status: { $in: ["a_regler", "en_cours"] }, status: { $nin: ["annulee", "remboursee"] } }),
  ]);
  const rows = statusPage.rows || [];
  const countStatuses = (statuses) => rows.reduce((sum, row) => sum + (statuses.includes(row.status) ? row.count : 0), 0);
  const totals = totalsPage.rows?.[0] || {};
  const items = paymentItems(products);
  return { vendor, products: items, orders: paymentItems(orders), stats: {
    paid: totals.count || 0, revenue_xof: (totals.sum_total_xof || 0) - (totals.sum_payment_refunded_amount || 0),
    awaitingPayment, toPrepare: countStatuses(["en_attente", "payee", "acceptee", "en_preparation"]), ready: countStatuses(["prete"]),
    products: items.length, unavailable: items.filter((item) => item.is_available === false).length,
    outOfStock: items.filter((item) => Number(item.stock_qty) === 0).length,
  } };
}