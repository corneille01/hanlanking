import { useEffect, useState } from "react";
import { openState } from "@/lib/opening";

/**
 * Statut d'ouverture calculé à partir des horaires du point de vente, à
 * l'heure du Bénin. Le calcul démarre après l'affichage : le serveur ne peut
 * pas connaître l'heure du visiteur, et un statut figé serait faux.
 */
export function OpenTag({ vendor, open, label }) {
  const [state, setState] = useState(null);

  useEffect(() => {
    if (!vendor) return undefined;
    const refresh = () => setState(openState(vendor));
    refresh();
    const timer = setInterval(refresh, 60 * 1000);
    return () => clearInterval(timer);
  }, [vendor]);

  const effective = vendor
    ? state || { open: vendor.is_open !== false, label: "" }
    : { open: Boolean(open), label: label || "" };

  const text = effective.label || (effective.open ? "Ouvert" : "Fermé");

  return (
    <span className="inline-flex items-center gap-[var(--s2)] text-[0.85rem] font-bold">
      <span
        className="inline-block h-[8px] w-[8px]"
        style={{ background: effective.open ? "var(--piment)" : "var(--trait)" }}
        aria-hidden="true"
      />
      <span style={{ color: effective.open ? "var(--piment)" : "var(--gris)" }}>{text}</span>
    </span>
  );
}