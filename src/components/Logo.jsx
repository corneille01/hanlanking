import { useState } from "react";
import { LOGO_ALT, LOGO_URL } from "@/lib/media";

/**
 * Logo HANLAN BÉNIN GO. L'image est fournie par l'exploitant (src/lib/media.js).
 * Tant qu'elle est absente, la marque typographique sert d'affichage de
 * remplacement : le nom reste lisible et cliquable.
 */
export function Logo() {
  const [broken, setBroken] = useState(false);

  if (LOGO_URL && !broken) {
    return (
      <img
        src={LOGO_URL}
        alt={LOGO_ALT}
        className="block h-[36px] w-auto max-w-[120px] object-contain sm:h-[44px] sm:max-w-[190px]"
        onError={() => setBroken(true)}
      />
    );
  }

  return (
    <span className="inline-flex items-center gap-[var(--s2)]">
      <span className="inline-block h-[10px] w-[10px] bg-braise" aria-hidden="true" />
      <span className="font-titre text-[1.3rem] font-extrabold leading-none tracking-[-0.02em]">
        HANLAN
      </span>
      <span className="font-titre text-[0.7rem] font-semibold leading-none text-[var(--gris)]">
        BÉNIN GO
      </span>
    </span>
  );
}