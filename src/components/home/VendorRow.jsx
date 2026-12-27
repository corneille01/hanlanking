import { useRef } from "react";
import { Link } from "@tanstack/react-router";
import { VendorCard } from "@/components/VendorCard";
import { SectionHeading } from "@/components/SectionHeading";

/**
 * Trois professionnels maximum. Sur téléphone, les cartes défilent
 * horizontalement, une par écran, avec des flèches pour se repérer ; sur
 * tablette et ordinateur, elles restent côte à côte.
 */
export function VendorRow({ vendors }) {
  const scroller = useRef(null);

  const scroll = (direction) => {
    const node = scroller.current;
    if (!node) return;
    node.scrollBy({ left: direction * node.clientWidth, behavior: "smooth" });
  };

  const items = vendors.slice(0, 3);

  return (
    <section className="u-section" aria-labelledby="vendeurs-titre">
      <div className="u-container">
        <SectionHeading
          id="vendeurs-titre"
          title="Professionnels à découvrir"
          intro="Grilladins de quartier, vendeuses d'akassa et de piron, restaurants de HANLAN : chaque fiche est vérifiée sur place, avec sa carte, ses prix, ses horaires et ses récompenses. Composez votre portion, recevez votre code de retrait et suivez la commande jusqu'à la remise."
        />

        <div className="relative mt-[var(--s5)]">
          <div
            ref={scroller}
            className="flex snap-x snap-mandatory gap-[var(--s4)] overflow-x-auto pb-[var(--s2)] sm:snap-none sm:flex-wrap sm:justify-center sm:overflow-visible sm:pb-0"
          >
            {items.map((vendor) => (
              <div
                key={vendor.slug}
                className="w-full shrink-0 snap-center sm:w-[calc(50%-var(--s4))] lg:w-[calc(33.333%-var(--s4))]"
              >
                <VendorCard vendor={vendor} />
              </div>
            ))}
          </div>

          {items.length > 1 ? (
            <>
              <button
                type="button"
                onClick={() => scroll(-1)}
                aria-label="Professionnel précédent"
                className="forme-ronde absolute left-0 top-1/2 z-10 flex h-[40px] w-[40px] -translate-y-1/2 items-center justify-center border border-[var(--filet)] bg-[var(--surface)] text-[var(--charbon)] shadow-[0_2px_10px_var(--filet)] sm:hidden"
              >
                <i className="fa-solid fa-chevron-left" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scroll(1)}
                aria-label="Professionnel suivant"
                className="forme-ronde absolute right-0 top-1/2 z-10 flex h-[40px] w-[40px] -translate-y-1/2 items-center justify-center border border-[var(--filet)] bg-[var(--surface)] text-[var(--charbon)] shadow-[0_2px_10px_var(--filet)] sm:hidden"
              >
                <i className="fa-solid fa-chevron-right" aria-hidden="true" />
              </button>
            </>
          ) : null}
        </div>

        <div className="mt-[var(--s5)] flex justify-center">
          <Link to="/vendeurs" className="btn btn-outline">
            <i className="fa-solid fa-list" aria-hidden="true" />
            Tout l'annuaire
          </Link>
        </div>
      </div>
    </section>
  );
}