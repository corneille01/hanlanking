import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { startKkiapayPayment, confirmKkiapayPayment } from "@/lib/server-fns-kkiapay";

export default function useKkiapayWidget(orderId, code) {
  const start = useServerFn(startKkiapayPayment);
  const confirm = useServerFn(confirmKkiapayPayment);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    const success = async (result) => {
      if (!alive || !result?.transactionId) return;
      setBusy(true);
      try { await confirm({ data: { order_id: orderId, code, transaction_id: result.transactionId } }); window.location.reload(); }
      catch (caught) { setError(caught.message); setBusy(false); }
    };
    const failed = () => { if (alive) { setBusy(false); setError("Le paiement n'a pas abouti. Son état sera vérifié par le serveur."); } };
    const loaded = () => {
      if (!alive) return;
      setReady(true);
      window.addSuccessListener?.(success);
      window.addFailedListener?.(failed);
    };
    if (window.openKkiapayWidget) loaded();
    else {
      const script = document.createElement("script"); script.src = "https://cdn.kkiapay.me/k.js"; script.async = true;
      script.onload = loaded;
      script.onerror = () => { if (alive) setError("Kkiapay est momentanément indisponible."); };
      document.body.appendChild(script);
    }
    return () => { alive = false; };
  }, [orderId, code]);
  const pay = async () => {
    setError(""); setBusy(true);
    try {
      const payment = await start({ data: { order_id: orderId, code } });
      window.openKkiapayWidget({ amount: String(payment.amount), key: payment.public_key, sandbox: false, position: "center", data: payment.state_data });
    } catch (caught) { setError(caught.message); }
    finally { setBusy(false); }
  };
  return { ready, busy, error, pay };
}