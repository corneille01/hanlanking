import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";
import { z } from "zod";

export const Route = createFileRoute("/api/payments-reconcile")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ request, context }) => {
        if (context.user.role !== "admin") return Response.json({ error: "forbidden" }, { status: 403 });
        const { order_id } = z.object({ order_id: z.string().min(1).max(80) }).parse(await request.json());
        const { reconcileStripeOrder } = await import("@/lib/stripe-events.server");
        const result = await reconcileStripeOrder(context.getBase44().asServiceRole, order_id);
        const order = result.order || await context.getBase44().asServiceRole.entities.Order.get(order_id);
        return Response.json({ reference: order.reference, payment_status: order.payment_status, status: order.status, duplicate: Boolean(result.duplicate) });
      },
    },
  },
});