import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useRouter } from "@tanstack/react-router";
import { setDeliveryQuote, setDeliveryStatus } from "@/lib/server-fns";

const NEXT_STEPS = [
  { status: "en_recuperation", label: "En récupération" },
  { status: "en_livraison", label: "En livraison" },
  { status: "livree", label: "Livrée" },
];

/** Saisie du tarif partenaire et suivi opérationnel, réservés au professionnel et à l'administration. */
export function DeliveryProActions({ order }) {
  const quote = useServerFn(setDeliveryQuote);
  const advance = useServerFn(setDeliveryStatus);
  const router = useRouter();
  const [fee, setFee] = useState(
    order.delivery_partner_fee_xof ? String(order.delivery_partner_fee_xof) : "",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (action) => {
    setError("");
    setBusy(true);
    try {
      await action();
      router.invalidate();
    } catch (caught) {
      setError(caught?.message || "Action impossible.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-[var(--s3)] border-t border-[var(--filet)] pt-[var(--s3)]">
      <p className="label">Tarif du partenaire (FCFA)</p>
      <div className="flex gap-[var(--s2)]">
        <input
          className="field"
          inputMode="numeric"
          value={fee}
          onChange={(event) => setFee(event.target.value.replace(/[^0-9]/g, ""))}
          placeholder="Montant annoncé par le partenaire"
        />
        <button
          type="button"
          className="btn btn-outline whitespace-nowrap"
          disabled={busy || !fee}
          onClick={() =>
            run(() =>
              quote({
                data: {
                  order_id: order.id,
                  partner_slug: order.delivery_partner || "manuel",
                  partner_fee_xof: Number(fee),
                },
              }),
            )
          }
        >
          Enregistrer
        </button>
      </div>
      <p className="aide mt-[var(--s2)]">
        La commission appliquée est celle paramétrée pour ce partenaire ; elle est nulle tant
        qu'aucune n'est fixée.
      </p>

      {order.delivery_status !== "non_demande" ? (
        <div className="mt-[var(--s3)] flex flex-wrap gap-[var(--s2)]">
          {NEXT_STEPS.map((step) => (
            <button
              key={step.status}
              type="button"
              className="btn btn-quiet text-[0.85rem]"
              disabled={busy || order.delivery_status === step.status}
              onClick={() => run(() => advance({ data: { order_id: order.id, status: step.status } }))}
            >
              {step.label}
            </button>
          ))}
        </div>
      ) : null}

      {error ? (
        <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--erreur)]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}