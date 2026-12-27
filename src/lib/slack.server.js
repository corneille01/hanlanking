import { formatXof } from "@/lib/format";

// Connexion Slack de l'équipe : le bot publie dans le canal des paiements.
export const SLACK_CONNECTOR = "slackbot";
// Renseigné dès que le canal de destination est connu (identifiant ou #nom).
export const SLACK_CHANNEL = "";

const API = "https://slack.com/api/chat.postMessage";

function paymentText(order) {
  const lines = [
    `Paiement Stripe confirmé - ${order.reference}`,
    `${formatXof(order.total_xof)} encaissés`,
    `${order.vendor_name}`,
    `${order.mode === "retrait" ? "Retrait sur place" : "Livraison"} - ${order.customer_name}`,
  ];
  if (order.is_gift && order.recipient_name) lines.push(`Cadeau pour ${order.recipient_name}`);
  return lines.join("\n");
}

/**
 * Prévient le canal Slack de l'équipe dès qu'un paiement Stripe est confirmé.
 * N'échoue jamais la confirmation : une panne Slack est seulement journalisée.
 */
export async function notifySlackPayment(service, order) {
  if (order.payment_provider !== "stripe") return { skipped: "not_stripe" };
  if (!SLACK_CHANNEL) return { skipped: "channel_not_configured" };
  try {
    const { accessToken } = await service.connectors.getConnection(SLACK_CONNECTOR);
    const response = await fetch(API, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify({ channel: SLACK_CHANNEL, text: paymentText(order) }),
    });
    const result = await response.json();
    if (!response.ok || !result.ok) {
      console.error("slack_payment_notify_failed", order.reference, result.error || response.status);
      return { ok: false };
    }
    return { ok: true, ts: result.ts };
  } catch (error) {
    console.error("slack_payment_notify_error", order.reference, error.message);
    return { ok: false };
  }
}