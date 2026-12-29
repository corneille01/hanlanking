import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";

/**
 * Rapprochement périodique des paiements, appelé par la tâche planifiée.
 * Aucune écriture financière n'est faite sans confirmation du prestataire.
 */
export const Route = createFileRoute("/api/payment-reconciliation")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ context }) => {
        if (context.user?.role !== "admin") {
          return Response.json({ error: "Forbidden" }, { status: 403 });
        }
        try {
          const { runPaymentReconciliation } = await import("@/lib/payment-reconcile.server");
          const summary = await runPaymentReconciliation(context.getBase44().asServiceRole);
          const { promoteDueOrders } = await import("@/lib/pickup.server");
          const ready = await promoteDueOrders(context.getBase44().asServiceRole);
          const { remindReceptions } = await import("@/lib/reception.server");
          await remindReceptions(context.getBase44().asServiceRole);
          return Response.json({ ok: true, ready, ...summary });
        } catch (error) {
          console.error("payment_reconciliation_failed", error.message);
          return Response.json({ error: "reconciliation_failed" }, { status: 500 });
        }
      },
    },
  },
});