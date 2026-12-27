import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createHostedCheckout } from "@/lib/server-fns";
import { getKkiapayPayment } from "@/lib/server-fns-kkiapay";
import { KkiapayPayButton } from "@/components/order/KkiapayPayButton";

export function PayOnlineButton({ orderId, code, disabled = false, provider, processing }) {
  const start = useServerFn(createHostedCheckout);
  const prepare = useServerFn(getKkiapayPayment);
  const [kkiapay, setKkiapay] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    prepare({ data: { order_id: orderId, code } })
      .then((result) => { if (alive) setKkiapay(result.enabled); })
      .catch((caught) => { if (alive) { setKkiapay(false); setError(caught.message); } });
    return () => { alive = false; };
  }, [orderId, code, provider, processing]);
  const pay = async () => {
    setError("");
    const framed = window.self !== window.top;
    const tab = framed ? window.open("", "_blank") : null;
    if (framed && !tab) { setError("Autorisez l'ouverture d'un nouvel onglet pour payer."); return; }
    if (tab) tab.opener = null;
    setBusy(true);
    try {
      const result = await start({ data: { order_id: orderId, code } });
      if (result.alreadyPaid) { tab?.close(); window.location.reload(); return; }
      if (!result.url) throw new Error("Le paiement n'a pas pu être préparé.");
      if (tab) tab.location.replace(result.url); else window.location.assign(result.url);
    } catch (caught) { tab?.close(); setError(caught.message); }
    finally { setBusy(false); }
  };
  return <div className="space-y-3">
    {kkiapay ? <KkiapayPayButton orderId={orderId} code={code} disabled={disabled || busy} /> : null}
    <button type="button" className="btn btn-outline w-full" onClick={pay} disabled={busy || disabled || (processing && provider === "kkiapay")}>
      {busy ? "Vérification du paiement…" : processing && provider === "stripe" ? "Reprendre le paiement Stripe" : "Payer par carte bancaire (Stripe)"}
    </button>
    <p className="aide">Stripe s'ouvre sur sa page bancaire sécurisée. Le professionnel attend la confirmation du prestataire avant d'accepter la commande.</p>
    {error ? <p className="text-erreur text-sm" role="alert">{error}</p> : null}
  </div>;
}