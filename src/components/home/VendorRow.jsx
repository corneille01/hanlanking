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
        <div className="mt-[var(--s5)] grid gap-[var(--s4)] sm:grid-cols-2 lg:grid-cols-3">
          {vendors.slice(0, 3).map((vendor) => (
            <VendorCard key={vendor.slug} vendor={vendor} />
          ))}
        </div>
      </div>
    </section>
  );
}