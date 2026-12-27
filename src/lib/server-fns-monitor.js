import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";

const items = (page) => (Array.isArray(page) ? page : (page?.items || []));

/**
 * Instantané de la surveillance des paiements, réservé à l'administration.
 * La page se rafraîchit ensuite sur les événements des registres concernés.
 */
export const getPaymentMonitor = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Surveillance réservée à l'administration."), { status: 403 });
    }
    const service = context.getBase44().asServiceRole;
    const pendingQuery = {
      payment_status: { $in: ["a_regler", "en_cours"] },
      status: { $nin: ["annulee", "remboursee"] },
    };
    const errorQuery = { state: { $in: ["error", "rejected"] } };

    const [alerts, pending, errors, pendingCount, errorCount] = await Promise.all([
      service.entities.PaymentAlert.filter({ status: "open" }, { sort: "-detected_at", limit: 20 }),
      service.entities.Order.filter(pendingQuery, { sort: "-created_date", limit: 20 }),
      service.entities.PaymentEvent.filter(errorQuery, { sort: "-created_date", limit: 20 }),
      service.entities.Order.count(pendingQuery),
      service.entities.PaymentEvent.count(errorQuery),
    ]);

    const alertList = items(alerts);
    return {
      alerts: alertList,
      pending: items(pending),
      errors: items(errors),
      stats: {
        alerts: alertList.length,
        critical: alertList.filter((alert) => alert.severity === "critical").length,
        pending: pendingCount,
        errors: errorCount,
      },
    };
  });