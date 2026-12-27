import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createCheckoutSession, createHostedCheckout } from "@/lib/server-fns";
import { getKkiapayPayment } from "@/lib/server-fns-kkiapay";
import { KkiapayPayButton } from "@/components/order/KkiapayPayButton";
import { StripeEmbeddedCheckout } from "@/components/order/StripeEmbeddedCheckout";

/**
 * Paiement en ligne d'une commande déjà enregistrée.
 * Deux moyens restent proposés ensemble : Kkiapay (Mobile Money, dans
 * l'application) et Stripe (carte bancaire, formulaire intégré à la page).
 * Le montant est toujours fixé côté serveur et le succès n'est retenu qu'après
 * vérification par le prestataire.
 */
export function PayOnlineButton({ orderId, code, disabled = false }) {
  const start = useServerFn(createCheckoutSession);
  const hosted = useServerFn(createHostedCheckout);
  const prepare = useServerFn(getKkiapayPayment);
  const [kkiapay, setKkiapay] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [checkout, setCheckout] = useState(null);

  useEffect(() => {
    let alive = true;
    prepare({ data: { order_id: orderId, code } })
      .then((result) => {
        if (alive) setKkiapay(result);
      })
      .catch(() => {
        if (alive) setKkiapay({ enabled: false });
      });
    return () => {
      alive = false;
    };
  }, [orderId, code]);

  const pay = async () => {
    setError("");
    setBusy(true);
    try {
      const result = await start({ data: { order_id: orderId, code } });
      if (result?.alreadyPaid) {
        window.location.reload();
        return;
      }
      if (!result?.clientSecret) throw new Error("Le paiement n'a pas pu être préparé.");
      setCheckout(result);
    } catch (caught) {
      setError(caught?.message || "Le paiement n'a pas pu être préparé.");
    } finally {
      setBusy(false);
    }
  };

  const kkiapayReady =
    kkiapay?.enabled && kkiapay?.public_key && !kkiapay.alreadyPaid && !kkiapay.error;

  return (
    <div className="space-y-[var(--s3)]">
      {kkiapayReady ? (
        <KkiapayPayButton
          orderId={orderId}
          code={code}
          amount={kkiapay.amount}
          publicKey={kkiapay.public_key}
          sandbox={kkiapay.sandbox}
          disabled={disabled}
        />
      ) : null}

      {/* Stripe reste toujours visible : l'absence de Kkiapay ou une erreur de
          son widget ne doit jamais supprimer le paiement par carte. */}
      <div className="border-t border-[var(--filet)] pt-[var(--s3)]">
        <button
          type="button"
          className="btn btn-outline w-full"
          onClick={pay}
          disabled={busy || disabled}
        >
          <i className="fa-solid fa-credit-card" aria-hidden="true" />
          {busy ? "Préparation du paiement…" : "Payer par carte bancaire (Stripe)"}
        </button>
        <p className="aide mt-[var(--s2)]">
          Le formulaire bancaire s'ouvre dans cette page : vous ne quittez pas HANLAN. Le
          professionnel n'est prévenu qu'après confirmation par le prestataire.
        </p>
      </div>

      {kkiapay?.error || error ? (
        <p className="text-[0.9rem] text-[var(--erreur)]" role="alert">
          {kkiapay?.error || error}
        </p>
      ) : null}

      <StripeEmbeddedCheckout
        open={Boolean(checkout)}
        onOpenChange={(next) => {
          if (!next) setCheckout(null);
        }}
        clientSecret={checkout?.clientSecret}
        publishableKey={checkout?.publishableKey}
        onCompleted={() => window.location.reload()}
        onFallback={async () => {
          // Dernier recours seulement : page de paiement Stripe, même commande.
          try {
            const result = await hosted({ data: { order_id: orderId, code } });
            if (result?.alreadyPaid) window.location.reload();
            else if (result?.url) window.location.assign(result.url);
            else setError("Le paiement n'a pas pu être préparé.");
          } catch (caught) {
            setError(caught?.message || "Le paiement n'a pas pu être préparé.");
          }
        }}
      />
    </div>
  );
}