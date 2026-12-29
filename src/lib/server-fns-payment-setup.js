import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";

/** Indique quelles clés sont présentes, sans jamais renvoyer leur valeur. */
export const getPaymentSetup = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Administration uniquement."), { status: 403 });
    }
    const { secrets } = await import("base44:runtime");
    const has = (name) => Boolean(secrets.get(name));
    const stripeKey = secrets.get("STRIPE_SECRET_KEY") || "";
    const live = /_live_/.test(stripeKey);
    return {
      checks: [
        ["STRIPE_SECRET_KEY", Boolean(stripeKey)],
        ["STRIPE_PUBLISHABLE_KEY", has("STRIPE_PUBLISHABLE_KEY")],
        ["STRIPE_WEBHOOK_SECRET (clé live)", has("STRIPE_WEBHOOK_SECRET")],
        ["STRIPE_TEST_WEBHOOK_SECRET (clé test)", has("STRIPE_TEST_WEBHOOK_SECRET")],
        ["KKIAPAY_PUBLIC_KEY", has("KKIAPAY_PUBLIC_KEY")],
        ["KKIAPAY_PRIVATE_KEY", has("KKIAPAY_PRIVATE_KEY")],
        ["KKIAPAY_SECRET_KEY", has("KKIAPAY_SECRET_KEY")],
        ["KKIAPAY_WEBHOOK_SECRET", has("KKIAPAY_WEBHOOK_SECRET")],
        ["PICKUP_QR_SECRET (retrait par QR)", has("PICKUP_QR_SECRET")],
        ["KKIAPAY_SANDBOX = false", secrets.get("KKIAPAY_SANDBOX") === "false"],
      ],
      stripeMode: stripeKey ? (live ? "réel" : "test") : "non configuré",
    };
  });
