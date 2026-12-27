import { secrets } from "base44:runtime";
import { paymentError } from "@/lib/payment-lock.server";

export const STRIPE_APP_ID = "6b1f47313396fd1eadc954e3";
export const stripeEnvironment = () => /_live_/.test(secrets.get("STRIPE_SECRET_KEY") || "") ? "live" : "test";
export async function stripeRequest(path, { method = "GET", params, idempotencyKey } = {}) {
  const key = secrets.get("STRIPE_SECRET_KEY");
  if (!key) throw paymentError("Stripe n'est pas configuré.", 503);
  const response = await fetch(`https://api.stripe.com/v1${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${key}`, "Stripe-Version": "2025-10-29.clover",
      ...(method !== "GET" ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    ...(params ? { body: params.toString() } : {}),
  });
  const body = await response.json();
  if (!response.ok) {
    console.error("stripe_api_error", path.split("?")[0], response.status, body.error?.code);
    throw paymentError(body.error?.message || "Vérification Stripe indisponible.", response.status >= 500 ? 502 : 409);
  }
  return body;
}