import { Link } from "@tanstack/react-router";
import { useIsNativeApp } from "@/lib/nativeApp";

/**
 * Bouton rond « Commander » du bas de page (téléphone et tablette), sur le
 * modèle des applications de commande : il ouvre l'annuaire des professionnels.
 * L'application installée garde ses onglets, donc pas de doublon.
 */
export function CommanderFab() {
  const native = useIsNativeApp();

  if (native) return null;

  return (
    <Link
      to="/vendeurs"
      aria-label="Commander : choisir un professionnel"
      className="forme-ronde fixed left-1/2 z-40 flex h-[64px] w-[64px] -translate-x-1/2 flex-col items-center justify-center bg-[var(--braise)] text-[var(--blanc)] shadow-[0_4px_14px_var(--voile)] lg:hidden"
      style={{ bottom: "calc(14px + env(safe-area-inset-bottom, 0px))" }}
    >
      <i className="fa-solid fa-utensils text-[1.1rem]" aria-hidden="true" />
      <span className="mt-[2px] text-[0.5rem] font-extrabold uppercase tracking-[0.04em]">
        Commander
      </span>
    </Link>
  );
}