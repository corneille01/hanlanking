import { Image } from "@/components/ui/image";
import { CROWN_ART } from "@/lib/crown-assets";
import { CROWN_CAP, CROWN_VALIDITY_MONTHS, formatCochons } from "@/lib/crowns";

/** Solde de cochons, progression vers le plafond et échéance du portefeuille. */
export function CrownBalance({ balance, cap = CROWN_CAP, expiresAt, expired }) {
  const value = Number(balance) || 0;
  const percent = Math.min(100, Math.max(0, Math.round((value / cap) * 100)));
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
      <div className="flex items-center justify-center gap-[var(--s3)]">
        <Image
          src={CROWN_ART.wallet}
          alt="Le Cochon Couronné, mascotte du programme"
          fittingType="fit"
          className="h-[64px] w-[64px] object-contain"
        />
        <div>
          <p className="text-[0.9rem] text-[var(--gris)]">Mon portefeuille</p>
          <p className="font-titre text-[2.4rem] font-extrabold leading-none">
            {formatCochons(value)}
          </p>
          <p className="text-[0.9rem] font-bold">cochon{value > 1 ? "s" : ""} couronné{value > 1 ? "s" : ""}</p>
        </div>
      </div>

      <div
        className="mt-[var(--s4)] h-[8px] w-full bg-[var(--cendre-2)]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={cap}
        aria-valuenow={value}
        aria-label="Progression vers le plafond"
      >
        <div className="h-full bg-[var(--gari)]" style={{ width: `${percent}%` }} />
      </div>
      <p className="aide mt-[var(--s2)]">
        {formatCochons(value)} / {formatCochons(cap)} cochons. Un cochon par 1 000 FCFA de produits
        payés, sans minimum d'achat, fractions conservées.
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