import { Link } from "@tanstack/react-router";
import { VendorCard } from "@/components/VendorCard";
import { SectionHeading } from "@/components/SectionHeading";

/**
 * Trois professionnels maximum. Sur téléphone, les cartes défilent
 * horizontalement, une par écran ; deux restent visibles sur tablette avec
 * défilement et trois sur ordinateur. Aucun bouton ne recouvre les cartes.
 */
export function VendorRow({ vendors }) {
  const items = vendors.slice(0, 3);

  return (
    <section className="u-section" aria-labelledby="vendeurs-titre">
      <div className="u-container lg:max-w-none">
        <SectionHeading
          wide
          id="vendeurs-titre"
          title="Professionnels à découvrir"
          intro="Grilladins de quartier, vendeuses d'akassa et de piron, restaurants de HANLAN : chaque fiche est vérifiée sur place, avec sa carte, ses prix, ses horaires et ses récompenses. Composez votre portion, recevez votre code de retrait et suivez la commande jusqu'à la remise."
        />

        <p className="mt-[var(--s3)] text-center text-[0.85rem] text-[var(--gris)] lg:hidden">
          <i className="fa-solid fa-arrows-left-right mr-[var(--s1)]" aria-hidden="true" />
          Faites glisser vers la droite ou la gauche pour voir les autres cartes.
        </p>

        <div className="relative mt-[var(--s5)]">
          <div className="flex snap-x snap-mandatory gap-[var(--s4)] overflow-x-auto pb-[var(--s2)] lg:snap-none lg:justify-center lg:overflow-visible lg:pb-0">
            {items.map((vendor) => (
              <div
                key={vendor.slug}
                className="w-full shrink-0 snap-start sm:w-[calc((100%-var(--s4))/2)] lg:w-[calc((100%-2*var(--s4))/3)]"
              >
                <VendorCard vendor={vendor} />
              </div>
            ))}
          </div>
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