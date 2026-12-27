import { useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { resolvePaymentAlert } from "@/lib/server-fns-payments";

const KIND_LABEL = {
  paid_not_recorded: "Encaissement non enregistré",
  order_paid_unverified: "Commande payée sans transaction vérifiable",
  pending_too_long: "Paiement en attente trop longtemps",
  webhook_unprocessed: "Notification non traitée",
  double_charge: "Double encaissement",
  refund_not_reflected: "Remboursement non reflété",
  provider_mismatch: "Paiement d'essai comptabilisé",
};

/** Incohérences financières confirmées, visibles de la seule administration. */
export function PaymentAlerts({ alerts = [] }) {
  const resolve = useServerFn(resolvePaymentAlert);
  const router = useRouter();
  const [busy, setBusy] = useState("");

  if (!alerts.length) {
    return (
      <section aria-labelledby="alertes-paiement-titre">
        <h2 id="alertes-paiement-titre" className="font-titre text-[1.3rem]">
          Alertes de paiement
        </h2>
        <p className="mt-[var(--s3)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
          Aucune incohérence financière détectée.
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby="alertes-paiement-titre">
      <h2 id="alertes-paiement-titre" className="font-titre text-[1.3rem]">
        Alertes de paiement
      </h2>
      <ul className="mt-[var(--s4)] space-y-[var(--s3)]">
        {alerts.map((alert) => (
          <li key={alert.id} className="card border-[var(--erreur)] p-[var(--s4)]">
            <p className="font-bold">
              {KIND_LABEL[alert.kind] || alert.kind}
              {alert.reference ? ` - ${alert.reference}` : ""}
            </p>
            <p className="mt-[var(--s1)] text-[0.9rem]">{alert.message}</p>
            <div className="mt-[var(--s3)] flex flex-wrap gap-[var(--s2)]">
              {alert.order_id ? (
                <Link
                  to="/commandes/$orderId"
                  params={{ orderId: alert.order_id }}
                  className="btn btn-outline h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                >
                  Voir la commande
                </Link>
              ) : null}
              <button
                type="button"
                className="btn btn-quiet h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                disabled={busy === alert.id}
                onClick={async () => {
                  setBusy(alert.id);
                  try {
                    await resolve({ data: { alert_id: alert.id } });
                    await router.invalidate();
                  } finally {
                    setBusy("");
                  }
                }}
              >
                Marquer résolue
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}