import { secrets } from "base44:runtime";
import { getRequest } from "@tanstack/react-start/server";

const STRIPE_API = "https://api.stripe.com/v1/checkout/sessions";
const STRIPE_VERSION = "2025-10-29.clover";

const fail = (message, status = 400) => Object.assign(new Error(message), { status });

const appId = () =>
  secrets.get("BASE44_APP_ID") ||
  (typeof process !== "undefined" ? process.env.BASE44_APP_ID : "") ||
  "";

/** Vérifie l'accès à la commande et le montant, jamais fournis par le client. */
async function prepare({ data, context, currentUser }) {
  const secretKey = secrets.get("STRIPE_SECRET_KEY");
  if (!secretKey) throw fail("Le paiement en ligne n'est pas encore configuré.", 503);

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

  return { service, order, secretKey, origin, amount };
}

/**
 * Crée la session de paiement. En mode `embedded`, le formulaire s'affiche dans
 * la page (aucune redirection) ; sinon Stripe sert sa propre page sécurisée.
 */
async function createSession({ order, secretKey, origin, amount, embedded }) {
  const params = new URLSearchParams();
  params.set("mode", "payment");
  if (embedded) {
    params.set("ui_mode", "embedded");
    params.set("redirect_on_completion", "never");
  } else {
    const back = `${origin}/commandes/${order.id}?code=${encodeURIComponent(order.access_code || "")}`;
    params.set("success_url", `${back}&paiement=succes&session_id={CHECKOUT_SESSION_ID}`);
    params.set("cancel_url", `${back}&paiement=annule`);
  }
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
  const wanted = embedded ? session?.client_secret : session?.url;
  if (!response.ok || !wanted) {
    console.error("Stripe checkout error", order.id, session?.error?.message);
    throw fail(session?.error?.message || "Le paiement n'a pas pu être préparé.", 502);
  }
  return session;
}

async function markPending(service, order, sessionId) {
  await service.entities.Order.update(order.id, {
    payment_method: "en_ligne",
    payment_provider: "stripe",
    payment_reference: sessionId,
    payment_status: "en_cours",
    status:
      order.status === "en_attente" || order.status === "en_attente_paiement"
        ? "paiement_en_cours"
        : order.status,
  });
}

/** Paiement intégré à la page : le client ne quitte pas l'application. */
export async function startCheckout({ data, context, currentUser }) {
  const prepared = await prepare({ data, context, currentUser });
  if (prepared.alreadyPaid) return { alreadyPaid: true };

  const publishableKey = secrets.get("STRIPE_PUBLISHABLE_KEY") || "";
  if (!publishableKey) throw fail("Le paiement en ligne n'est pas encore configuré.", 503);

  const { service, order, secretKey, origin, amount } = prepared;
  const session = await createSession({ order, secretKey, origin, amount, embedded: true });
  await markPending(service, order, session.id);

  return { clientSecret: session.client_secret, publishableKey, sessionId: session.id };
}

/**
 * Repli : page de paiement Stripe, utilisée seulement si le formulaire intégré
 * ne peut pas s'afficher (navigateur ancien, script bloqué).
 */
export async function startHostedCheckout({ data, context, currentUser }) {
  const prepared = await prepare({ data, context, currentUser });
  if (prepared.alreadyPaid) return { alreadyPaid: true };

  const { service, order, secretKey, origin, amount } = prepared;
  const session = await createSession({ order, secretKey, origin, amount, embedded: false });
  await markPending(service, order, session.id);

  return { url: session.url, sessionId: session.id };
}