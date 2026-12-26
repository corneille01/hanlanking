import { CROWN_KIND, formatCochons } from "@/lib/crowns";

const dateOf = (value) =>
  value
    ? new Date(value).toLocaleString("fr-FR", {
        timeZone: "Africa/Porto-Novo",
        dateStyle: "short",
        timeStyle: "short",
      })
    : "";

const ACTIONS = {
  parametres: "Paramètres modifiés",
  suspension_participation: "Participation suspendue",
  correction_solde: "Correction de solde",
  financement_offre: "Financement d'une offre",
};

/** Journal d'audit des opérations d'administration et historique des mouvements. */
export function CrownAdminAudit({ audit = [], history = [], pendingClaims = 0, dateLabel = "" }) {
  return (
    <>
      <section aria-labelledby="crown-audit" className="text-start">
        <h3 id="crown-audit" className="font-titre text-[1rem]">
          Journal d'audit
        </h3>
        {audit.length ? (
          <ul className="mt-[var(--s2)] divide-y divide-[var(--filet)] border-y border-[var(--filet)] text-[0.85rem]">
            {audit.map((entry) => (
              <li key={entry.id} className="py-[var(--s2)]">
                <p className="font-semibold">{ACTIONS[entry.action] || entry.action}</p>
                <p className="text-[var(--gris)]">
                  {entry.actor} · {dateOf(entry.created_date)}
                  {entry.target_id ? ` · ${entry.target_type} ${entry.target_id.slice(0, 8)}` : ""}
                </p>
                {entry.old_value || entry.new_value ? (
                  <p className="text-[0.78rem] text-[var(--gris)]">
                    {entry.old_value || "—"} → {entry.new_value || "—"}
                  </p>
                ) : null}
                {entry.reason ? (
                  <p className="text-[0.78rem]">Motif : {entry.reason}</p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
            Aucune opération administrative enregistrée.
          </p>
        )}
      </section>

      <section aria-labelledby="crown-mouvements" className="text-start">
        <h3 id="crown-mouvements" className="font-titre text-[1rem]">
          Mouvements de points
        </h3>
        <p className="aide">
          {pendingClaims} récompense(s) en attente de retrait{dateLabel ? ` · ${dateLabel}` : ""}
        </p>
        <ul className="mt-[var(--s2)] divide-y divide-[var(--filet)] border-y border-[var(--filet)] text-[0.9rem]">
          {history.map((entry) => {
            const kind = CROWN_KIND[entry.kind] || CROWN_KIND.acquisition;
            return (
              <li
                key={entry.id}
                className="flex items-start justify-between gap-[var(--s2)] py-[var(--s2)]"
              >
                <div className="min-w-0">
                  <p className="break-words font-semibold">{entry.reason || kind.label}</p>
                  <p className="text-[0.8rem] text-[var(--gris)]">
                    {entry.user} · {kind.label} · {dateOf(entry.created_date)}
                  </p>
                </div>
                <span
                  className="whitespace-nowrap font-bold"
                  style={{ color: Number(entry.points) >= 0 ? "var(--piment)" : "var(--erreur)" }}
                >
                  {Number(entry.points) >= 0 ? "+" : ""}
                  {formatCochons(entry.points)}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}