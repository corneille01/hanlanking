import { VendorCard } from "@/components/VendorCard";
import { SectionHeading } from "@/components/SectionHeading";

export function VendorRow({ vendors }) {
  return (
    <section className="u-section" aria-labelledby="vendeurs-titre">
      <div className="u-container">
        <SectionHeading
          id="vendeurs-titre"
          title="Professionnels à découvrir"
          intro="Les fiches portant la mention « Démo » sont des exemples fictifs affichés pendant la construction de la plateforme."
          action={
            <a href="/vendeurs" className="btn btn-outline">
              Tout l'annuaire
            </a>
          }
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
      </div>
    </section>
  );
}