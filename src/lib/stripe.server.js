import { secrets } from "base44:runtime";
import { getRequest } from "@tanstack/react-start/server";

const STRIPE_API = "https://api.stripe.com/v1/checkout/sessions";
const STRIPE_VERSION = "2025-10-29.clover";

const fail = (message, status = 400) => Object.assign(new Error(message), { status });

const appId = () =>
  secrets.get("BASE44_APP_ID") ||
  (typeof process !== "undefined" ? process.env.BASE44_APP_ID : "") ||
  "";

/**
 * Prépare un paiement Stripe intégré à la page : la session est créée en mode
 * `embedded`, le client reste donc dans l'application (aucune redirection).
 * Le montant vient de la commande enregistrée côté serveur, jamais du client,
 * et le paiement n'est retenu qu'après confirmation par le prestataire.
 */
export async function startCheckout({ data, context, currentUser }) {
  const secretKey = secrets.get("STRIPE_SECRET_KEY");
  if (!secretKey) throw fail("Le paiement en ligne n'est pas encore configuré.", 503);

  const publishableKey = secrets.get("STRIPE_PUBLISHABLE_KEY") || "";
  if (!publishableKey) throw fail("Le paiement en ligne n'est pas encore configuré.", 503);

  // L'origine publique de l'application est fournie par la plateforme ; elle
  // n'est jamais déduite de la requête du navigateur.
  const origin = (getRequest()?.headers?.get("Base44-Api-Url") || "").replace(/\/+$/, "");
  if (!origin) throw fail("Origine publique de l'application indisponible.", 500);

  const service = context.getBase44().asServiceRole;
  const order = await service.entities.Order.get(data.order_id).catch(() => null);
  if (!order) throw fail("Commande introuvable.", 404);

  const user = await currentUser(context);
  const allowed =
    (user && (user.role === "admin" || order.customer_user_id === user.id)) ||
    (data.code && order.access_code && data.code === order.access_code);
  if (!allowed) throw fail("Cette commande n'est pas accessible depuis ce compte.", 403);
  if (order.payment_status === "regle") return { alreadyPaid: true };
  if (order.status === "annulee" || order.status === "remboursee") {
    throw fail("Cette commande a été annulée.", 409);
  }

  const amount = Math.round(Number(order.total_xof) || 0);
  if (amount <= 0) throw fail("Le montant de la commande est invalide.", 409);

  const params = new URLSearchParams();
  params.set("mode", "payment");
  params.set("ui_mode", "embedded");
  // Le paiement terminé reste dans l'application : c'est la page qui confirme.
  params.set("redirect_on_completion", "never");
  params.set("client_reference_id", order.id);
  params.set("metadata[order_id]", order.id);
  params.set("metadata[base44_app_id]", appId());
  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", "xof");
  params.set("line_items[0][price_data][unit_amount]", String(amount));
  params.set(
    "line_items[0][price_data][product_data][name]",
    `Commande ${order.reference} — ${order.vendor_name}`,
  );
  params.append("payment_method_types[]", "card");

  const response = await fetch(STRIPE_API, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Stripe-Version": STRIPE_VERSION,
      "Idempotency-Key":
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${order.id}-${Date.now()}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  const session = await response.json().catch(() => null);
  if (!response.ok || !session?.client_secret) {
    console.error("Stripe checkout error", order.id, session?.error?.message);
    throw fail(session?.error?.message || "Le paiement n'a pas pu être préparé.", 502);
  }

  await service.entities.Order.update(order.id, {
    payment_method: "en_ligne",
    payment_provider: "stripe",
    payment_reference: session.id,
    payment_status: "en_cours",
    status:
      order.status === "en_attente" || order.status === "en_attente_paiement"
        ? "paiement_en_cours"
        : order.status,
  });

  return { clientSecret: session.client_secret, publishableKey, sessionId: session.id };
}