import { createFileRoute } from "@tanstack/react-router";
import { paymentWebhookAuth } from "@/lib/payment-webhook-middleware";

export const Route = createFileRoute("/api/public-routes/kkiapay-webhook")({
  server: {
    middleware: [paymentWebhookAuth("kkiapay")],
    handlers: {
      POST: async ({ request, context }) => {
        const raw = await request.text();
        if (raw.length > 64000) return Response.json({ error: "payload_too_large" }, { status: 413 });
        try {
          const { handleKkiapayEvent } = await import("@/lib/kkiapay-events.server");
          const result = await handleKkiapayEvent(context.getBase44().asServiceRole, JSON.parse(raw));
          return Response.json({ received: true, duplicate: Boolean(result?.duplicate), ignored: Boolean(result?.ignored) });
        } catch (error) {
          console.error("kkiapay_webhook_failed", error.message);
          return Response.json({ error: "payment_event_not_applied" }, { status: error.status || 500 });
        }
      },
    },
  },
});