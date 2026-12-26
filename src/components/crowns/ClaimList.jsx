import { CROWN_CATEGORIES } from "@/lib/crowns";

const STATUS = {
  a_recuperer: { label: "À retirer", color: "var(--gari)" },
  remise: { label: "Remise", color: "var(--piment)" },
  annulee: { label: "Annulée", color: "var(--erreur)" },
};

/** Récompenses réservées par le client, avec leur code de retrait. */
export function ClaimList({ claims }) {
  if (!claims.length) {
    return (
      <p className="mt-[var(--s3)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
        Aucune récompense réservée pour le moment. Échangez vos cochons contre une boisson, une
        portion d'akassa ou une boule de piron.
      </p>
    );
  }

  return (
    <ul className="mt-[var(--s4)] space-y-[var(--s3)]">
      {claims.map((claim) => {
        const status = STATUS[claim.status] || STATUS.a_recuperer;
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
              {claim.status === "a_recuperer" ? " · présentez ce code en boutique" : ""}
            </p>
            <p className="font-mono text-[1.2rem] font-bold tracking-[0.12em]">{claim.code}</p>
            <p className="text-[0.78rem] text-[var(--gris)]">
              {claim.total_points ?? claim.cost_points} cochons ·{" "}
              {new Date(claim.created_date).toLocaleDateString("fr-FR", {
                timeZone: "Africa/Porto-Novo",
              })}
            </p>
          </li>
        );
      })}
    </ul>
  );
}