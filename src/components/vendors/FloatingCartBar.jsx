import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { formatXof } from "@/lib/format";

/**
 * Panier flottant : total toujours visible, sans masquer la navigation ni
 * bloquer le défilement. Rendu directement dans <body> pour rester au-dessus
 * du contenu quel que soit le parent, en couche z-40, sous les modales (z-50).
 * Affiché à toutes les largeurs, y compris sur tablette : le comportement est
 * identique au téléphone.
 */
export function FloatingCartBar({ count, subtotal, minimum, onView }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const remaining = minimum > 0 ? Math.max(0, minimum - subtotal) : 0;

  if (!mounted) return null;

  return createPortal(
    <div role="region" aria-label="Votre sélection" className="barre-panier fixed inset-x-0 z-[45] border-t border-filet bg-surface px-[var(--s3)] py-[var(--s2)] shadow-[0_-4px_12px_var(--filet)]">
      <div className="mx-auto flex max-w-[720px] items-center gap-[var(--s3)]">
        <div className="min-w-0 flex-1">
          <p className="text-[0.75rem] leading-tight text-[var(--gris)]">
            {count} article{count > 1 ? "s" : ""}
          </p>
          <p className="font-titre text-[1.1rem] font-bold leading-tight">{formatXof(subtotal)}</p>
          {remaining > 0 ? (
            <p className="text-[0.72rem] leading-tight text-[var(--erreur)]">
              Encore {formatXof(remaining)}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          className="btn btn-primary shrink-0 px-[var(--s3)] text-[0.9rem]"
          onClick={onView}
        >
          Voir mon panier
        </button>
      </div>
    </div>,
    document.body,
  );
}