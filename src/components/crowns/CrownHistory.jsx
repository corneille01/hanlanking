import { CROWN_KIND, formatCochons } from "@/lib/crowns";

/** Historique des mouvements de Couronnes, du plus récent au plus ancien. */
export function CrownHistory({ entries }) {
  if (!entries.length) {
    return (
      <p className="mt-[var(--s3)] text-[0.95rem] text-[var(--gris)]">
        Aucun cochon pour le moment. Ils apparaîtront après votre première commande livrée ou
        remise.
      </p>
    );
  }

  return (
    <ul className="mt-[var(--s4)] divide-y divide-[var(--filet)] border-y border-[var(--filet)]">
      {entries.map((entry) => {
        const kind = CROWN_KIND[entry.kind] || CROWN_KIND.acquisition;
        const positive = Number(entry.points) >= 0;
        return (
          <li key={entry.id} className="flex items-start justify-between gap-[var(--s3)] py-[var(--s3)]">
            <div>
              <p className="text-[0.95rem] font-semibold">{entry.reason || kind.label}</p>
              <p className="text-[0.82rem] text-[var(--gris)]">
                {kind.label} ·{" "}
                {new Date(entry.created_date).toLocaleDateString("fr-FR", {
                  timeZone: "Africa/Porto-Novo",
                })}
                {entry.code ? ` · ${entry.code}` : ""}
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
    </ul>
  );
}