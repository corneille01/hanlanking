import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createCheckoutSession } from "@/lib/server-fns";
import { getKkiapayPayment } from "@/lib/server-fns-kkiapay";
import { StripeEmbeddedCheckout } from "@/components/order/StripeEmbeddedCheckout";
import { KkiapayPayButton } from "@/components/order/KkiapayPayButton";

export function PayOnlineButton({ orderId, code, disabled = false, provider, processing }) {
  const start = useServerFn(createCheckoutSession);
  const prepare = useServerFn(getKkiapayPayment);
  const [kkiapay, setKkiapay] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [card, setCard] = useState(null);
  const [completed, setCompleted] = useState(false);
  useEffect(() => {
    let alive = true;
    prepare({ data: { order_id: orderId, code } })
      .then((result) => { if (alive) setKkiapay(result.enabled); })
      .catch((caught) => { if (alive) { setKkiapay(false); setError(caught.message); } });
    return () => { alive = false; };
  }, [orderId, code, provider, processing]);
  const pay = async () => {
    setError("");
    setBusy(true);
    try {
      const result = await start({ data: { order_id: orderId, code } });
      if (result.alreadyPaid) { window.location.reload(); return; }
      if (!result.clientSecret) throw new Error("Le paiement n'a pas pu être préparé.");
      setCard(result);
    } catch (caught) { setError(caught.message); }
    finally { setBusy(false); }
  };
  if (completed) {
    return <div className="space-y-3" role="status">
      <p>Paiement envoyé. La confirmation de Stripe est en cours de vérification, ne payez pas une seconde fois.</p>
      <button type="button" className="btn btn-outline w-full" onClick={() => window.location.reload()}>Actualiser le statut</button>
    </div>;
  }
  if (card) {
    return <div className="space-y-3">
      <StripeEmbeddedCheckout clientSecret={card.clientSecret} publishableKey={card.publishableKey} onCompleted={() => setCompleted(true)} />
      <button type="button" className="btn btn-quiet w-full" onClick={() => setCard(null)}>Changer de moyen de paiement</button>
    </div>;
  }
  return <div className="space-y-3">
    {kkiapay ? <KkiapayPayButton orderId={orderId} code={code} disabled={disabled || busy} /> : null}
    <button type="button" className="btn btn-outline w-full" onClick={pay} disabled={busy || disabled || (processing && provider === "kkiapay")}>
      {busy ? "Préparation du paiement…" : "Payer par carte bancaire"}
    </button>
    <p className="aide">Cartes Visa et Mastercard. La saisie se fait ici, dans un formulaire sécurisé par Stripe.</p>
    {error ? <p className="text-erreur text-sm" role="alert">{error}</p> : null}
  </div>;
}
