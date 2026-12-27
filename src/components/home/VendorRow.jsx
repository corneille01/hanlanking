import { Link } from "@tanstack/react-router";
import { VendorCard } from "@/components/VendorCard";
import { SectionHeading } from "@/components/SectionHeading";

export function VendorRow({ vendors }) {
  return (
    <section className="u-section" aria-labelledby="vendeurs-titre">
      <div className="u-container">
        <SectionHeading
          id="vendeurs-titre"
          title="Professionnels à découvrir"
          intro="Grilladins de quartier, vendeuses d'akassa et de piron, restaurants de hanlan : chaque fiche est vérifiée sur place, avec sa carte, ses prix, ses horaires et ses récompenses. Composez votre portion, recevez votre code de retrait et suivez la commande jusqu'à la remise."
        />
        {/* Trois cartes sur ordinateur, quatre sur tablette : la quatrième
            reste réservée aux largeurs intermédiaires. */}
        <div className="mt-[var(--s5)] grid gap-[var(--s4)] sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-3">
          {vendors.slice(0, 4).map((vendor, index) => (
            <div key={vendor.slug} className={index === 3 ? "lg:hidden" : undefined}>
              <VendorCard vendor={vendor} />
            </div>
          ))}
        </div>
        {/* L'accès à l'annuaire complet reste sous les cartes. */}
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