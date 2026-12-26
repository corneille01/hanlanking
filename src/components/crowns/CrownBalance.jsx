import { CROWN_CAP, CROWN_VALIDITY_MONTHS } from "@/lib/crowns";

/** Solde de cochons, plafond et échéance du portefeuille. */
export function CrownBalance({ balance, cap = CROWN_CAP, expiresAt, expired }) {
  const date = expiresAt
    ? new Date(expiresAt).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        timeZone: "Africa/Porto-Novo",
      })
    : "";

  return (
    <div className="card p-[var(--s5)] text-center">
      <p className="text-[0.9rem] text-[var(--gris)]">Mon portefeuille</p>
      <p className="font-titre text-[2.6rem] font-extrabold leading-none">
        <i className="fa-solid fa-crown mr-[var(--s3)] text-[var(--gari)]" aria-hidden="true" />
        {balance}
      </p>
      <p className="text-[0.9rem] font-bold">cochon{balance > 1 ? "s" : ""}</p>
      <p className="aide mt-[var(--s2)]">
        Plafond : {cap} cochons. Un cochon par 1 000 FCFA réglés, crédité quand la commande est
        livrée ou remise.
      </p>
      <p className="aide mt-[var(--s1)]">
        {expired
          ? "Vos cochons ont expiré : une nouvelle commande relance le programme."
          : date
            ? `Valables jusqu'au ${date}, prolongés de ${CROWN_VALIDITY_MONTHS} mois à chaque commande.`
            : `Validité de ${CROWN_VALIDITY_MONTHS} mois à partir de votre première commande.`}
      </p>
    </div>
  );
}