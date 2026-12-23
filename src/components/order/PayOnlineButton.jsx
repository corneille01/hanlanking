import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createCheckoutSession } from "@/lib/server-fns";

/**
 * Paiement en ligne d'une commande déjà enregistrée.
 * Le montant est fixé côté serveur ; le navigateur ne fait qu'ouvrir la page
 * de paiement du prestataire.
 */
export function PayOnlineButton({ orderId, code, disabled = false }) {
  const start = useServerFn(createCheckoutSession);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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
      {error ? (
        <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--erreur)]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}