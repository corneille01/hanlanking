import { useState } from "react";
import { Image } from "@/components/ui/image";
import { BRAND } from "@/lib/brand";

/**
 * Logo HANLAN, adapté à la plateforme : la pastille ronde au cochon couronné sur
 * téléphone, la version horizontale à partir de la tablette. Si les fichiers de
 * marque sont indisponibles, le nom en texte prend le relais.
 */
export function Logo() {
  const [broken, setBroken] = useState(false);

  if (broken) {
    return (
      <span className="font-titre text-[1.5rem] font-extrabold leading-none text-[var(--kpete)]">
        HANLAN
      </span>
    );
  }

  return (
    <span className="inline-flex items-center">
      <Image
        src={BRAND.SQUARE}
        alt="HANLAN, le cochon couronné dans le H"
        fittingType="fit"
        className="block h-[52px] w-[52px] object-contain sm:hidden"
        onError={() => setBroken(true)}
      />
      <Image
        src={BRAND.LOCKUP}
        alt="HANLAN"
        fittingType="fit"
        className="hidden h-[46px] w-auto object-contain mix-blend-multiply sm:block"
        onError={() => setBroken(true)}
      />
    </span>
  );
}