import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
// Estimations : à ajuster selon les relevés réels des prestataires.
const KKIAPAY_RATE = 0.01;
const STRIPE_RATE = 0.0315;
const STRIPE_FIXED_XOF = 164;

export const getMargin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user?.role !== "admin") {
      throw Object.assign(new Error("Administration uniquement."), { status: 403 });
    }
    const service = context.getBase44().asServiceRole;
    const options = { sort: "-created_date", limit: 500 };
    const [sales, courses, orders] = await Promise.all([
      service.entities.Payout.filter({}, options),
      service.entities.DeliveryPayout.filter({ status: { $ne: "annule" } }, options),
      service.entities.Order.filter({ payment_status: "regle" }, options),
    ]);
    const total = (rows) => listOf(rows).reduce((sum, row) => sum + Number(row.commission_xof || 0), 0);
    const fees = listOf(orders)
      .filter((o) => o.payment_environment === "live")
      .reduce((sum, o) => {
        const amount = Number(o.total_xof || 0);
        if (o.payment_provider === "kkiapay") return sum + Math.round(amount * KKIAPAY_RATE);
        if (o.payment_provider === "stripe") return sum + Math.round(amount * STRIPE_RATE) + STRIPE_FIXED_XOF;
        return sum;
      }, 0);
    const commissions = total(sales) + total(courses);
    return { commissions, fees, net: commissions - fees };
  });

/** Rapprochement : ce qui devrait exister et n'existe pas, ou demande une décision. */
export const getAnomalies = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user?.role !== "admin") {
      throw Object.assign(new Error("Administration uniquement."), { status: 403 });
    }
    const service = context.getBase44().asServiceRole;
    const options = { sort: "-created_date", limit: 500 };
    const [orders, sales, courses] = await Promise.all([
      service.entities.Order.filter({}, options),
      service.entities.Payout.filter({}, options),
      service.entities.DeliveryPayout.filter({}, options),
    ]);
    const sold = new Set(listOf(sales).map((p) => p.order_id));
    const delivered = new Set(listOf(courses).map((p) => p.order_id));
    const found = [];
    for (const o of listOf(orders)) {
      const add = (issue) => found.push({ key: `${o.id}-${issue}`, reference: o.reference, issue });
      const live = o.payment_environment === "live" && o.payment_status === "regle";
      if (live && o.picked_up_at && !sold.has(o.id)) add("Retrait sans reversement professionnel");
      if (live && o.delivered_at && o.total_xof > o.subtotal_xof - (o.discount_xof || 0) && !delivered.has(o.id)) {
        add("Livraison sans reversement partenaire");
      }
      if (o.delivery_dispute && !o.delivered_at) add("Livraison contestée");
      if (o.payment_issue) add("Paiement en anomalie");
    }
    return found;
  });
