import useKkiapayWidget from "@/hooks/useKkiapayWidget";

export function KkiapayPayButton({ orderId, code, disabled }) {
  const { ready, busy, error, pay } = useKkiapayWidget(orderId, code);
  return <div>
    <button type="button" className="btn btn-primary w-full" onClick={pay} disabled={!ready || busy || disabled}>
      {busy ? "Préparation du paiement…" : "Payer par Mobile Money (Kkiapay)"}
    </button>
    <p className="aide mt-2">Mobile Money via Kkiapay. La confirmation est reçue et vérifiée par le serveur.</p>
    {error ? <p className="mt-2 text-sm text-erreur" role="alert">{error}</p> : null}
  </div>;
}