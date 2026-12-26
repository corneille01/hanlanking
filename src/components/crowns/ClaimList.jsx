import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { cancelCrownClaim } from "@/lib/server-fns-crowns";
import { CROWN_CATEGORIES, claimIsExpired, formatCochons } from "@/lib/crowns";

const dateOf = (value) =>
  value
    ? new Date(value).toLocaleDateString("fr-FR", { timeZone: "Africa/Porto-Novo" })
    : "";

/** Récompenses réservées : code, statut et annulation avant remise. */
export function ClaimList({ claims }) {
  const cancel = useServerFn(cancelCrownClaim);
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const run = async (claim) => {
    setBusy(claim.id);
    setError("");
    try {
      await cancel({ data: { claim_id: claim.id } });
      router.invalidate();
    } catch (caught) {
      setError(caught?.message || "Annulation impossible.");
    } finally {
      setBusy("");
    }
  };

  if (!claims.length) {
    return (
      <p className="mt-[var(--s3)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
        Aucune récompense réservée pour le moment. Échangez vos cochons contre une boisson locale,
        une portion d'akassa ou une boule de piron.
      </p>
    );
  }

  return (
    <>
      {error ? (
        <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--erreur)]" role="alert">
          {error}
        </p>
      ) : null}
      <ul className="mt-[var(--s4)] space-y-[var(--s3)]">
        {claims.map((claim) => {
          const expired = claimIsExpired(claim);
          const status = expired
            ? { label: "Expirée", color: "var(--erreur)" }
            : claim.status === "remise"
              ? { label: "Remise", color: "var(--piment)" }
              : claim.status === "annulee"
                ? { label: "Annulée", color: "var(--erreur)" }
                : { label: "À retirer", color: "var(--gari)" };
          const category = CROWN_CATEGORIES[claim.category] || CROWN_CATEGORIES.boisson;
          return (
            <li key={claim.id} className="card p-[var(--s4)] text-center">
              <p className="font-titre text-[1rem] font-bold">
                <i className={`fa-solid ${category.icon} mr-[var(--s2)]`} aria-hidden="true" />
                {claim.quantity || 1} × {claim.product_name}
              </p>
              <p className="text-[0.85rem] text-[var(--gris)]">{claim.vendor_name}</p>
              <p className="mt-[var(--s2)] text-[0.8rem]">
                <span className="font-bold" style={{ color: status.color }}>
                  {status.label}
                </span>
                {claim.status === "a_recuperer" && !expired
                  ? " · présentez ce code en boutique"
                  : ""}
              </p>
              <p className="font-mono text-[1.2rem] font-bold tracking-[0.12em]">{claim.code}</p>
              <p className="text-[0.78rem] text-[var(--gris)]">
                {formatCochons(claim.total_points ?? claim.cost_points)} cochons ·{" "}
                {dateOf(claim.created_date)}
                {claim.expires_at && claim.status === "a_recuperer"
                  ? ` · valable jusqu'au ${dateOf(claim.expires_at)}`
                  : ""}
              </p>
              {claim.status === "a_recuperer" ? (
                <button
                  type="button"
                  className="btn btn-danger mt-[var(--s2)] w-full text-[0.85rem]"
                  disabled={busy === claim.id}
                  onClick={() => run(claim)}
                >
                  Annuler et récupérer mes cochons
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </>
  );
}