import { useState } from "react";
import { Image } from "@/components/ui/image";

/** Marque : la tête du cochon couronné au milieu du H de HANLAN. */
const MARK_URL =
  "https://media.base44.com/images/public/6b1f47313396fd1eadc954e3/42f564eac69f134d0be8d1de63b127ac_generated_image.png";

/**
 * Logo HANLAN BÉNIN GO : la marque illustrée (cochon couronné dans le H) suivie
 * du nom. Si l'image est indisponible, le H typographique la remplace.
 */
export function Logo() {
  const [broken, setBroken] = useState(false);

  return (
    <span className="inline-flex items-center gap-[var(--s2)]">
      {broken ? (
        <span className="font-titre text-[1.6rem] font-extrabold leading-none text-[var(--kpete)]">
          H
        </span>
      ) : (
        <Image
          src={MARK_URL}
          alt="Cochon couronné dans le H de HANLAN"
          fittingType="fill"
          className="block h-[38px] w-[38px] shrink-0 object-cover sm:h-[44px] sm:w-[44px]"
          onError={() => setBroken(true)}
        />
      )}
      <span className="text-start leading-none">
        <span className="block font-titre text-[1.15rem] font-extrabold tracking-[-0.01em] sm:text-[1.3rem]">
          HANLAN
        </span>
        <span className="mt-[3px] block font-titre text-[0.6rem] font-semibold tracking-[0.16em] text-[var(--gris)]">
          BÉNIN GO
        </span>
      </span>
    </span>
  );
}