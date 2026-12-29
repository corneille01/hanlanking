import { useEffect, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";

/**
 * Formulaire de carte Stripe affiché dans la page. Sa fin n'a aucune valeur
 * comptable : seule la confirmation vérifiée côté serveur fait foi.
 */
export function StripeEmbeddedCheckout({ clientSecret, publishableKey, onCompleted }) {
  const [node, setNode] = useState(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!node) return undefined;
    let alive = true;
    let checkout = null;
    (async () => {
      try {
        const stripe = await loadStripe(publishableKey);
        if (!stripe) throw new Error("Le module de paiement n'a pas pu être chargé.");
        const instance = await stripe.initEmbeddedCheckout({ clientSecret, onComplete: onCompleted });
        if (!alive) return instance.destroy();
        checkout = instance;
        checkout.mount(node);
        setReady(true);
      } catch (caught) {
        if (alive) setError(caught?.message || "Le formulaire n'a pas pu être affiché.");
      }
    })();
    return () => {
      alive = false;
      checkout?.destroy();
    };
  }, [node, clientSecret, publishableKey]);

  return (
    <div>
      {!ready && !error ? <p className="aide" role="status">Chargement du formulaire…</p> : null}
      {error ? <p className="text-erreur text-sm" role="alert">{error}</p> : null}
      <div ref={setNode} />
    </div>
  );
}
