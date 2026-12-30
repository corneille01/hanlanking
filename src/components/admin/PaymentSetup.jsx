import { Check, X } from "lucide-react";
import { useEffect, useState } from "react";
import { getPaymentSetup } from "@/lib/server-fns-payment-setup";

const WEBHOOKS = ["/api/public-routes/stripe-webhook", "/api/public-routes/kkiapay-webhook"];

export function PaymentSetup() {
  const [setup, setSetup] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getPaymentSetup().then(setSetup).catch(() => setFailed(true));
  }, []);

  return (
    <section className="card mt-[var(--s4)] p-[var(--s4)]">
      <h2 className="font-titre text-lg">Configuration des paiements</h2>
      {failed ? <p role="alert">Impossible de lire la configuration.</p> : null}
      {setup ? (
        <>
          <p>Mode Stripe : {setup.stripeMode}</p>
          <ul>
            {setup.checks.map(([name, ok]) => (
              <li key={name}>{ok ? <Check aria-label="présent" className="mr-2 inline h-4 w-4 text-[var(--piment)]" /> : <X aria-label="absent" className="mr-2 inline h-4 w-4 text-[var(--erreur)]" />}{name}</li>
            ))}
          </ul>
          <p className="mt-2">Adresses de notification à déclarer chez les prestataires :</p>
          <ul>
            {WEBHOOKS.map((path) => (
              <li key={path} className="break-all">{window.location.origin + path}</li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}
