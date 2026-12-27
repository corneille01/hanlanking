import { createFileRoute } from "@tanstack/react-router";
import { paymentWebhookAuth } from "@/lib/payment-webhook-middleware";


export const Route = createFileRoute("/api/public-routes/stripe-webhook")({
  server: {
    middleware: [paymentWebhookAuth("stripe")],
    handlers: {
      POST: async ({ context }) => {
        try {
          const { handleStripeEvent } = await import("@/lib/stripe-events.server");
          const result = await handleStripeEvent(context.getBase44().asServiceRole, context.caller);
          return Response.json({ received: true, duplicate: Boolean(result?.duplicate), ignored: Boolean(result?.ignored) });
        } catch (error) {
          console.error("stripe_webhook_failed", context.caller.id, error.message);
          return Response.json({ error: "payment_event_not_applied" }, { status: error.status || 500 });
        }
      },
    },
  },
});