import { secrets } from "base44:runtime";
import { paymentError } from "@/lib/payment-lock.server";

export function kkiapayKeys() {
  return {
    publicKey: secrets.get("KKIAPAY_PUBLIC_KEY") || "", privateKey: secrets.get("KKIAPAY_PRIVATE_KEY") || "",
    secretKey: secrets.get("KKIAPAY_SECRET_KEY") || "", webhookSecret: secrets.get("KKIAPAY_WEBHOOK_SECRET") || "",
    mode: secrets.get("KKIAPAY_SANDBOX"),
  };
}
export function isKkiapayReady() {
  const keys = kkiapayKeys();
  return Boolean(keys.publicKey && keys.privateKey && keys.secretKey && keys.webhookSecret && keys.mode === "false");
}
export async function verifyKkiapayTransaction(transactionId) {
  if (!isKkiapayReady()) throw paymentError("Les identifiants de production Kkiapay et le secret de notification sont requis.", 503);
  const keys = kkiapayKeys();
  const response = await fetch("https://api.kkiapay.me/api/v1/transactions/status", {
    method: "POST", headers: { "Content-Type": "application/json", "x-api-key": keys.publicKey, "x-private-key": keys.privateKey, "x-secret-key": keys.secretKey },
    body: JSON.stringify({ transactionId }),
  });
  const result = await response.json();
  if (!response.ok) {
    console.error("kkiapay_verification_failed", transactionId, response.status);
    throw paymentError("La transaction Kkiapay n'a pas pu être vérifiée.", 502);
  }
  if (result.transactionId !== transactionId) throw paymentError("Référence Kkiapay incohérente.");
  return result;
}