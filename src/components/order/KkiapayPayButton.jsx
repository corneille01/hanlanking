import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { confirmKkiapayPayment } from "@/lib/server-fns-kkiapay";

const SCRIPT_SRC = "https://cdn.kkiapay.me/k.js";

/**
 * Paiement Kkiapay : le widget s'ouvre dans l'application (Mobile Money ou
 * carte), le client ne quitte jamais HANLAN. Le succès n'est retenu qu'après
 * vérification serveur de la transaction.
 */
export function KkiapayPayButton({ orderId, code, amount, publicKey, sandbox, disabled }) {
  const confirm = useServerFn(confirmKkiapayPayment);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const current = useRef({ orderId, code });

  useEffect(() => {
    current.current = { orderId, code };
  }, [orderId, code]);

  useEffect(() => {
    if (window.openKkiapayWidget) {
      setReady(true);
      return undefined;
    }
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => setReady(true);
    script.onerror = () => setError("Le service de paiement n'a pas pu être chargé.");
    document.body.appendChild(script);
    return () => {
      script.onload = null;
    };
  }, []);

  useEffect(() => {
    if (!ready) return undefined;

    const onSuccess = async (response) => {
      const transactionId = response?.transactionId;
      if (!transactionId) return;
      setBusy(true);
      try {
        await confirm({
          data: {
            order_id: current.current.orderId,
            code: current.current.code,
            transaction_id: transactionId,
          },
        });
        window.location.reload();
      } catch (caught) {
        setError(caught?.message || "Le paiement n'a pas pu être confirmé.");
        setBusy(false);
      }
    };
    const onFailed = () => {
      setBusy(false);
      setError("Le paiement n'a pas abouti. Vous pouvez réessayer.");
    };

    window.addSuccessListener?.(onSuccess);
    window.addFailedListener?.(onFailed);
    return undefined;
  }, [ready]);

  const pay = () => {
    setError("");
    if (!window.openKkiapayWidget) {
      setError("Le service de paiement n'est pas encore disponible.");
      return;
    }
    setBusy(true);
    window.openKkiapayWidget({
      amount: String(amount),
      key: publicKey,
      sandbox: Boolean(sandbox),
      position: "center",
      theme: "#6B1624",
      data: orderId,
    });
  };

  return (
    <div>
      <button
        type="button"
        className="btn btn-primary w-full"
        onClick={pay}
        disabled={busy || disabled || !ready}
      >
        <i className="fa-solid fa-mobile-screen-button" aria-hidden="true" />
        {busy ? "Paiement en cours…" : "Payer par Mobile Money"}
      </button>
      <p className="aide mt-[var(--s2)]">
        Mobile Money (MTN, Moov) ou carte bancaire. Le paiement s'ouvre dans HANLAN.
        {sandbox ? " Mode test Kkiapay : aucun débit réel n'est effectué." : ""}
      </p>
      {error ? (
        <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--erreur)]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}