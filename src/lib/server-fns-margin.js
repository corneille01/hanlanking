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
