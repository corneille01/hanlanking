import { secrets } from "base44:runtime";

const fail = (message, status = 400) => Object.assign(new Error(message), { status });

/** Clés Kkiapay : clé publique (widget), clé privée et clé secrète (serveur). */
export function kkiapayKeys() {
  return {
    publicKey: secrets.get("KKIAPAY_PUBLIC_KEY") || "",
    privateKey: secrets.get("KKIAPAY_PRIVATE_KEY") || "",
    secretKey: secrets.get("KKIAPAY_SECRET_KEY") || "",
    sandbox: String(secrets.get("KKIAPAY_SANDBOX") || "true").toLowerCase() !== "false",
  };
}

/**
 * Le widget et la vérification serveur fonctionnent avec la clé publique et la
 * clé privée. La clé secrète et le secret du webhook renforcent le contrôle
 * quand ils sont renseignés, sans bloquer l'encaissement.
 */
export function isKkiapayReady() {
  const { publicKey, privateKey } = kkiapayKeys();
  return Boolean(publicKey && privateKey);
}

/**
 * Vérification serveur d'une transaction Kkiapay (jamais depuis le navigateur).
 * `status` vaut « SUCCESS » et `amount` porte le montant réellement encaissé.
 */
export async function verifyKkiapayTransaction(transactionId) {
  const { publicKey, privateKey, secretKey, sandbox } = kkiapayKeys();
  if (!publicKey || !privateKey) {
    throw fail("Le paiement Kkiapay n'est pas encore configuré.", 503);
  }

  const headers = {
    "Content-Type": "application/json",
    "x-api-key": publicKey,
    "x-private-key": privateKey,
  };
  if (secretKey) headers["x-secret-key"] = secretKey;

  const base = sandbox ? "https://api-sandbox.kkiapay.me" : "https://api.kkiapay.me";
  const response = await fetch(`${base}/api/v1/transactions/status`, {
    method: "POST",
    headers,
    body: JSON.stringify({ transactionId }),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    console.error("Kkiapay verify error", transactionId, response.status, payload?.message);
    throw fail("La transaction Kkiapay n'a pas pu être vérifiée.", 502);
  }
  return payload;
}