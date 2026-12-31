import { CROWN_KIND, formatCochons } from "@/lib/crowns";

const round = (value) => Math.round((Number(value) || 0) * 100) / 100;

const dateOf = (value) =>
  value
    ? new Date(value).toLocaleDateString("fr-FR", { timeZone: "Africa/Porto-Novo" })
    : "";

/** Historique des mouvements, du plus récent au plus ancien, avec solde après opération. */
export function CrownHistory({ entries, expired = [] }) {
  if (!entries.length && !expired.length) {
    return (
      <p className="mt-[var(--s3)] text-[0.95rem] text-[var(--gris)]">
        Aucun cochon pour le moment. Ils apparaîtront après votre première commande livrée ou
        remise.
      </p>
    );
  }

  const ascending = [...entries].sort(
    (a, b) => new Date(a.created_date) - new Date(b.created_date),
  );
  let running = 0;
  const rows = ascending.map((entry) => {
    running = round(running + Number(entry.points || 0));
    return { ...entry, balance: running };
  });
  rows.reverse();

  return (
    <ul className="mt-[var(--s4)] divide-y divide-[var(--filet)] border-y border-[var(--filet)] text-start">
      {rows.map((entry) => {
        const kind = CROWN_KIND[entry.kind] || CROWN_KIND.acquisition;
        const positive = Number(entry.points) >= 0;
        return (
          <li key={entry.id} className="flex items-start justify-between gap-[var(--s3)] py-[var(--s3)]">
            <div className="min-w-0">
              <p className="break-words text-[0.95rem] font-semibold">
                {entry.reason || kind.label}
              </p>
              <p className="texte-app text-[0.82rem] text-[var(--gris)]">
                {kind.label} · {dateOf(entry.created_date)}
                {entry.code ? ` · ${entry.code}` : ""}
              </p>
              <p className="texte-app text-[0.78rem] text-[var(--gris)]">
                Solde après opération : {formatCochons(entry.balance)}
              </p>
            </div>
            <span
              className="whitespace-nowrap font-bold"
              style={{ color: positive ? "var(--piment)" : "var(--erreur)" }}
            >
              {positive ? "+" : ""}
              {formatCochons(entry.points)}
            </span>
          </li>
        );
      })}

      {expired.map((lot) => (
        <li
          key={`expired-${lot.id}`}
          className="flex items-start justify-between gap-[var(--s3)] py-[var(--s3)]"
        >
          <div>
            <p className="text-[0.95rem] font-semibold">Points expirés</p>
            <p className="texte-app text-[0.82rem] text-[var(--gris)]">Expirés le {dateOf(lot.expires_at)}</p>
          </div>
          <span className="whitespace-nowrap font-bold text-[var(--erreur)]">
            -{formatCochons(lot.remaining)}
          </span>
        </li>
      ))}
    </ul>
  );
}