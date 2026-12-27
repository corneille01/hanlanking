import { useState } from "react";
import { Link } from "@tanstack/react-router";

/**
 * Choix du point de vente analysé. Le panneau s'ouvre sous le bouton, sur fond
 * blanc, et défile quand le professionnel gère beaucoup d'établissements.
 */
export function VendorScopePicker({ vendors, scope, search }) {
  const [open, setOpen] = useState(false);
  const current = vendors.find((vendor) => vendor.id === scope);

  return (
    <div className="relative mx-auto mt-[var(--s4)] w-full max-w-[420px]">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((value) => !value)}
        className="btn btn-outline w-full justify-between"
      >
        <span className="min-w-0 flex-1 truncate text-start">
          <i className="fa-solid fa-store mr-[var(--s2)]" aria-hidden="true" />
          {current ? current.name : "Tous mes établissements"}
        </span>
        <i
          className={`fa-solid ${open ? "fa-chevron-up" : "fa-chevron-down"} text-[0.8rem]`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="listbox"
          aria-label="Point de vente analysé"
          className="absolute inset-x-0 top-[calc(100%+4px)] z-30 max-h-[260px] overflow-y-auto border border-[var(--filet)] bg-[var(--surface)] shadow-[0_8px_24px_var(--filet)]"
        >
          <Link
            to="/pro/statistiques"
            search={{ ...search, pdv: undefined }}
            resetScroll={false}
            onClick={() => setOpen(false)}
            className="flex min-h-[var(--cible-min)] items-center px-[var(--s3)] text-[0.9rem] font-semibold hover:bg-[var(--cendre-2)]"
          >
            <i className="fa-solid fa-layer-group mr-[var(--s2)]" aria-hidden="true" />
            Tous mes établissements
          </Link>
          {vendors.map((vendor) => (
            <Link
              key={vendor.id}
              to="/pro/statistiques"
              search={{ ...search, pdv: vendor.id }}
              resetScroll={false}
              onClick={() => setOpen(false)}
              className={`flex min-h-[var(--cible-min)] items-center border-t border-[var(--filet)] px-[var(--s3)] text-[0.9rem] hover:bg-[var(--cendre-2)] ${
                vendor.id === scope ? "font-bold text-[var(--kpete)]" : "font-semibold"
              }`}
            >
              <i className="fa-solid fa-store mr-[var(--s2)]" aria-hidden="true" />
              <span className="min-w-0 truncate">{vendor.name}</span>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}