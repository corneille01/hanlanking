import { secrets } from "base44:runtime";
import { stripeEnvironment } from "@/lib/stripe-api.server";
import { paymentError } from "@/lib/payment-lock.server";

export async function verifyStripeCaller({ request }) {
  const secret = secrets.get(stripeEnvironment() === "live" ? "STRIPE_WEBHOOK_SECRET" : "STRIPE_TEST_WEBHOOK_SECRET") || (stripeEnvironment() === "test" ? secrets.get("STRIPE_WEBHOOK_SECRET") : "");
  if (!secret) throw paymentError("Secret webhook Stripe absent.", 503);
  const raw = await request.text();
  if (raw.length > 1000000) return null;
  const parts = String(request.headers.get("stripe-signature") || "").split(",").map((part) => part.trim().split("="));
  const timestamp = parts.find(([key]) => key === "t")?.[1];
  if (!timestamp || !Number.isFinite(Number(timestamp)) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return null;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const signed = new TextEncoder().encode(`${timestamp}.${raw}`);
  let valid = false;
  for (const [name, value] of parts) {
    if (name !== "v1" || !/^[a-fA-F0-9]{64}$/.test(value || "")) continue;
    const signature = Uint8Array.from(value.match(/../g), (pair) => parseInt(pair, 16));
    if (await crypto.subtle.verify("HMAC", key, signature, signed)) valid = true;
  }
  if (!valid) { console.error("stripe_webhook_invalid_signature"); return null; }
  const event = JSON.parse(raw);
  return event?.id && event?.data?.object && event?.type ? event : null;
}

export async function verifyKkiapayCaller({ request }) {
  const secret = secrets.get("KKIAPAY_WEBHOOK_SECRET");
  if (!secret) throw paymentError("Secret webhook Kkiapay absent.", 503);
  const provided = request.headers.get("x-kkiapay-secret") || "";
  if (provided.length !== secret.length) return null;
  let difference = 0;
  for (let i = 0; i < secret.length; i += 1) difference |= provided.charCodeAt(i) ^ secret.charCodeAt(i);
  return difference === 0 ? { provider: "kkiapay" } : null;
}