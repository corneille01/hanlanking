import { Image } from "@/components/ui/image";
import { CROWN_ART } from "@/lib/crown-assets";

/**
 * Badge public du programme, alimenté par la participation réelle du
 * professionnel. La seconde indication n'apparaît que si une récompense est
 * réellement disponible.
 */
export function CrownBadge({ rewards = false, compact = false }) {
  if (compact) {
    return (
      <span className="inline-flex flex-wrap items-center gap-[6px]">
        <span className="inline-flex items-center gap-[4px] border border-[var(--gari)] px-[6px] py-[2px] text-[0.72rem] font-bold text-[var(--kpete)]">
          <Image
            src={CROWN_ART.wallet}
            alt=""
            fittingType="fit"
            className="h-[16px] w-[16px] object-contain"
          />
          Cochons couronnés
        </span>
        {rewards ? (
          <span className="inline-flex items-center gap-[4px] border border-[var(--piment)] px-[6px] py-[2px] text-[0.72rem] font-bold text-[var(--piment)]">
            Récompenses ici
          </span>
        ) : null}
      </span>
    );
  }

  return (
    <div className="flex flex-col gap-[var(--s2)]">
      <div className="flex items-start gap-[var(--s3)] border border-[var(--gari)] p-[var(--s3)]">
        <Image
          src={CROWN_ART.badge}
          alt="Le Cochon Couronné, partenaire du programme"
          fittingType="fit"
          className="h-[52px] w-[52px] shrink-0 object-contain"
        />
        <div className="min-w-0">
          <p className="font-titre text-[0.95rem] font-bold uppercase tracking-[0.04em]">
            Partenaire Cochons Couronnés
          </p>
          <p className="justifie mt-[var(--s1)] text-[0.85rem] text-[var(--gris)]">
            Vos achats éligibles chez ce professionnel vous permettent de gagner des Cochons
            Couronnés sur HANLAN.
          </p>
        </div>
      </div>

      {rewards ? (
        <div className="flex items-start gap-[var(--s3)] border border-[var(--piment)] p-[var(--s3)]">
          <Image
            src={CROWN_ART.rewards}
            alt=""
            fittingType="fit"
            className="h-[52px] w-[52px] shrink-0 object-contain"
          />
          <div className="min-w-0">
            <p className="font-titre text-[0.95rem] font-bold uppercase tracking-[0.04em]">
              Récompenses disponibles ici
            </p>
            <p className="justifie mt-[var(--s1)] text-[0.85rem] text-[var(--gris)]">
              Ce professionnel remet des boissons locales, des portions d'akassa ou des boules de
              piron contre vos cochons, dans la limite de son quota.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}