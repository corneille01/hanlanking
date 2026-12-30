import { formatXof } from "@/lib/format";
import { notify } from "@/lib/notify.server";

// Adresse de l'équipe qui reçoit les alertes de paiement.
const ALERT_EMAIL = "contact@pelify.app";
const APP_URL = "https://hanlan.base44.app";

const items = (page) => (Array.isArray(page) ? page : (page?.items || []));

/**
 * Prévient l'administration dès qu'un paiement Stripe est confirmé :
 * une alerte dans le tableau de bord (cloche) et un e-mail à l'équipe.
 * Ne fait jamais échouer la confirmation : une panne d'envoi est journalisée.
 */
export async function notifyPaymentConfirmed(service, order) {
  if (order.payment_provider !== "stripe") return { skipped: "not_stripe" };

  const admins = items(await service.entities.User.filter({ role: "admin" }));
  for (const admin of admins.slice(0, 20)) {
    await notify(service, {
      user_id: admin.id,
      user_email: admin.email,
      kind: "paiement",
      title: `Paiement Stripe confirmé - ${order.reference}`,
      body: `${formatXof(order.total_xof)} encaissés chez ${order.vendor_name}. La commande attend l'acceptation du professionnel.`,
      action_url: `/commandes/${order.id}`,
      dedupe_key: `paid-admin-${order.id}-${admin.id}`,
    });
  }

  let email = { sent: false };
  try {
    const result = await service.integrations.Core.SendEmail({
      to: ALERT_EMAIL,
      template_name: "PaymentConfirmed",
      category: "transactional",
      variables: {
        reference: order.reference,
        amount: formatXof(order.total_xof),
        vendor: order.vendor_name,
        customer: order.customer_name,
        mode: order.mode === "retrait" ? "Retrait sur place" : "Livraison",
        payment_reference: order.stripe_payment_intent_id || order.payment_reference || "",
        // Alerte destinée à l'équipe : page protégée, sans le code d'accès du client.
        order_url: `${APP_URL}/admin/paiements`,
      },
    });
    email = { sent: Boolean(result?.success), reason: result?.reason };
    if (!result?.success) {
      console.error("payment_alert_email_refused", order.reference, result?.reason);
    }
  } catch (error) {
    console.error("payment_alert_email_failed", order.reference, error.message);
  }

  return { admins: admins.length, email };
}