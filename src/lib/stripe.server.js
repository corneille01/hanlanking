import { secrets } from "base44:runtime";
import { getRequest } from "@tanstack/react-start/server";
import { stripeRequest, stripeEnvironment, STRIPE_APP_ID } from "@/lib/stripe-api.server";
import { openPaymentOrder, assertPayableVendor } from "@/lib/payment-access.server";
import { withPaymentLock, paymentError, paymentItems } from "@/lib/payment-lock.server";
import { canPay } from "@/lib/payment-status";
import { reconcileStripeOrder } from "@/lib/stripe-events.server";

async function startSession({ data, context }, embedded) {
  const { service, order } = await openPaymentOrder(context, data);
  // An existing charge is checked at Stripe, not inferred from a browser return URL.
  if (order.payment_provider === "stripe" && order.payment_reference) await reconcileStripeOrder(service, order.id);
  return withPaymentLock(service, order.id, async (fresh) => {
    if (!canPay(fresh)) {
      if (["regle", "partiellement_rembourse"].includes(fresh.payment_status)) return { alreadyPaid: true };
      throw paymentError("Cette commande ne peut pas être payée à nouveau.");
    }
    const header = getRequest().headers.get("Base44-Api-Url");
    if (!header) throw paymentError("Origine publique de l'application indisponible.", 503);
    const origin = new URL(header).origin;
    const amount = Number(fresh.total_xof);
    if (!Number.isSafeInteger(amount) || amount <= 0) throw paymentError("Montant de commande invalide.");
    const environment = stripeEnvironment();
    await assertPayableVendor(service, fresh, environment);
    const publishableKey = secrets.get("STRIPE_PUBLISHABLE_KEY") || "";
    if (embedded && !publishableKey.startsWith(`pk_${environment}_`)) {
      throw paymentError("La clé publique Stripe (STRIPE_PUBLISHABLE_KEY) est absente ou ne correspond pas à la clé secrète.", 503);
    }
    const reply = (session) => embedded
      ? { clientSecret: session.client_secret, publishableKey, sessionId: session.id }
      : { url: session.url, sessionId: session.id };
    const attempts = paymentItems(await service.entities.PaymentAttempt.filter({ order_id: fresh.id, provider: "stripe", environment, state: { $in: ["pending", "processing"] } }, { sort: "-created_date", limit: 10 }));
    for (const attempt of attempts) {
      if (!attempt.provider_reference) continue;
      const session = await stripeRequest(`/checkout/sessions/${encodeURIComponent(attempt.provider_reference)}`);
      if (session.status === "open") {
        if (embedded ? session.client_secret : session.url) return reply(session);
        // Session d'un autre type : on la ferme avant d'en créer une nouvelle.
        await stripeRequest(`/checkout/sessions/${encodeURIComponent(session.id)}/expire`, { method: "POST" });
      }
      if (session.status === "complete") throw paymentError("Un paiement est déjà en vérification. Ne payez pas une seconde fois.");
      await service.entities.PaymentAttempt.update(attempt.id, { state: "canceled" });
    }
    if (fresh.payment_provider === "kkiapay" && fresh.payment_status === "en_cours") throw paymentError("Le paiement Mobile Money doit d'abord être vérifié.");
    const account = await stripeRequest("/account");
    const attempt = await service.entities.PaymentAttempt.create({ order_id: fresh.id, provider: "stripe", expected_amount: amount, currency: "xof", environment, merchant_account_id: account.id, state: "pending" });
    const back = `${origin}/commandes/${fresh.id}?code=${encodeURIComponent(fresh.access_code || "")}`;
    const params = new URLSearchParams({ mode: "payment", client_reference_id: fresh.id });
    const done = `${back}&paiement=verification&session_id={CHECKOUT_SESSION_ID}`;
    if (embedded) {
      params.set("ui_mode", "embedded");
      // Link déplace le formulaire et masque des champs sur téléphone.
      params.set("wallet_options[link][display]", "never");
      params.set("redirect_on_completion", "if_required");
      params.set("return_url", done);
    } else {
      params.set("success_url", done);
      params.set("cancel_url", back);
    }
    for (const [key, value] of Object.entries({ order_id: fresh.id, base44_app_id: STRIPE_APP_ID, attempt_id: attempt.id })) {
      params.set(`metadata[${key}]`, value);
      params.set(`payment_intent_data[metadata][${key}]`, value);
    }
    params.set("line_items[0][quantity]", "1");
    params.set("line_items[0][price_data][currency]", "xof");
    params.set("line_items[0][price_data][unit_amount]", String(amount));
    params.set("line_items[0][price_data][product_data][name]", `Commande ${fresh.reference} - ${fresh.vendor_name}`);
    params.append("payment_method_types[]", "card");
    const session = await stripeRequest("/checkout/sessions", { method: "POST", params, idempotencyKey: attempt.id });
    await service.entities.PaymentAttempt.update(attempt.id, { provider_reference: session.id });
    await service.entities.Order.update(fresh.id, {
      payment_method: "en_ligne", payment_provider: "stripe", payment_reference: session.id,
      stripe_session_id: session.id, payment_attempt_id: attempt.id, payment_status: "en_cours",
      payment_expected_amount: amount, payment_currency: "xof", payment_environment: environment,
      ...(["en_attente", "paiement_en_cours"].includes(fresh.status) ? { status: "en_attente_paiement" } : {}),
    });
    return reply(session);
  });
}

export const startHostedCheckout = (args) => startSession(args, false);
export const startCheckout = (args) => startSession(args, true);
