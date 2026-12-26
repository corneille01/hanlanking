import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createCheckoutSession } from "@/lib/server-fns";
import { getKkiapayPayment } from "@/lib/server-fns-kkiapay";
import { KkiapayPayButton } from "@/components/order/KkiapayPayButton";

/**
 * Paiement en ligne d'une commande déjà enregistrée.
 * Le montant est fixé côté serveur. Kkiapay (Mobile Money) est proposé en
 * priorité et s'ouvre dans l'application ; Stripe reste le repli par carte.
 */
export function PayOnlineButton({ orderId, code, disabled = false }) {
  const start = useServerFn(createCheckoutSession);
  const prepare = useServerFn(getKkiapayPayment);
  const [kkiapay, setKkiapay] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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

  if (kkiapay?.enabled && kkiapay?.public_key && !kkiapay.alreadyPaid && !kkiapay.error) {
    return (
      <KkiapayPayButton
        orderId={orderId}
        code={code}
        amount={kkiapay.amount}
        publicKey={kkiapay.public_key}
        sandbox={kkiapay.sandbox}
        disabled={disabled}
      />
    );
  }

  const pay = async () => {
    setError("");
    const framed = typeof window !== "undefined" && window.self !== window.top;
    const tab = framed ? window.open("", "_blank") : null;
    if (framed && !tab) {
      setError("Autorisez les fenêtres surgissantes pour continuer vers le paiement.");
      return;
    }
    if (tab) tab.opener = null;

    setBusy(true);
    try {
      const result = await start({ data: { order_id: orderId, code } });
      if (result?.alreadyPaid) {
        window.location.reload();
        return;
      }
      if (tab) tab.location.replace(result.url);
      else window.location.assign(result.url);
    } catch (caught) {
      if (tab) tab.close();
      setError(caught?.message || "Le paiement n'a pas pu être ouvert.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        className="btn btn-primary w-full"
        onClick={pay}
        disabled={busy || disabled}
      >
        <i className="fa-solid fa-credit-card" aria-hidden="true" />
        {busy ? "Ouverture du paiement…" : "Payer en ligne par carte"}
      </button>
      {kkiapay?.error || error ? (
        <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--erreur)]" role="alert">
          {kkiapay?.error || error}
        </p>
      ) : null}
    </div>
  );
}