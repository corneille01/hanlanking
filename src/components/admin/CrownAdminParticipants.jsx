import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { suspendVendorParticipation } from "@/lib/server-fns-crown-admin";
import { formatCochons } from "@/lib/crowns";

/** Participants au programme : cumul, récompenses, quotas et suspension. */
export function CrownAdminParticipants({ participants, onChanged }) {
  const suspend = useServerFn(suspendVendorParticipation);
  const [reasons, setReasons] = useState({});
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const run = async (vendor) => {
    const reason = (reasons[vendor.id] || "").trim();
    if (reason.length < 3) {
      setError("Indiquez un motif de suspension.");
      return;
    }
    setBusy(vendor.id);
    setError("");
    try {
      await suspend({ data: { vendor_id: vendor.id, reason } });
      toast.success("Participation suspendue.");
      await onChanged?.();
    } catch (caught) {
      setError(caught?.message || "Suspension impossible.");
    } finally {
      setBusy("");
    }
  };

  return (
    <section aria-labelledby="crown-participants" className="text-start">
      <h3 id="crown-participants" className="font-titre text-[1rem]">
        Professionnels participants ({participants.length})
      </h3>
      {error ? (
        <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--erreur)]" role="alert">
          {error}
        </p>
      ) : null}

      {participants.length ? (
        <ul className="mt-[var(--s2)] space-y-[var(--s2)]">
          {participants.map((vendor) => (
            <li key={vendor.id} className="card p-[var(--s3)]">
              <p className="font-bold">
                {vendor.name} <span className="text-[0.8rem] text-[var(--gris)]">· {vendor.commune}</span>
              </p>
              <p className="text-[0.82rem] text-[var(--gris)]">
                Cumul : {vendor.crown_earn ? "oui" : "non"} · Récompenses :{" "}
                {vendor.crown_redeem ? "oui" : "non"} · {vendor.offers_active} offre(s) · quota{" "}
                {formatCochons(vendor.quota_claimed)}/{formatCochons(vendor.quota_total)}
              </p>
              <div className="mt-[var(--s2)] flex flex-col gap-[var(--s2)] sm:flex-row">
                <input
                  type="text"
                  className="field flex-1"
                  placeholder="Motif de la suspension"
                  aria-label={`Motif de suspension pour ${vendor.name}`}
                  value={reasons[vendor.id] || ""}
                  onChange={(event) =>
                    setReasons((current) => ({ ...current, [vendor.id]: event.target.value }))
                  }
                />
                <button
                  type="button"
                  className="btn btn-danger text-[0.85rem]"
                  disabled={busy === vendor.id}
                  onClick={() => run(vendor)}
                >
                  Suspendre la participation
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
          Aucun professionnel ne participe pour le moment.
        </p>
      )}
    </section>
  );
}