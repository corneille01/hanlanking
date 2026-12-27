import { createMiddleware } from "@tanstack/react-start";

// Server middleware keeps provider secrets and verification outside the client bundle.
export const paymentWebhookAuth = (provider) => createMiddleware({ type: "request" }).server(async ({ request, context, next }) => {
  const { verifyStripeCaller, verifyKkiapayCaller } = await import("@/lib/payment-webhook-auth.server");
  const verify = provider === "stripe" ? verifyStripeCaller : verifyKkiapayCaller;
  let caller = null;
  try {
    caller = await verify({ request: request.clone(), context });
  } catch (error) {
    console.error("payment_webhook_not_configured", provider, error.message);
    return Response.json({ error: "not_configured" }, { status: 503 });
  }
  if (!caller) {
    console.error("payment_webhook_invalid_signature", provider);
    return Response.json({ error: "invalid_signature" }, { status: 401 });
  }
  return next({ context: { caller } });
});