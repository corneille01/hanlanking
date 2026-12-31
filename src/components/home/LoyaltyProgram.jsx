import { Link } from "@tanstack/react-router";
import { SectionHeading } from "@/components/SectionHeading";
import { CROWN_VALIDITY_DAYS, CROWNS_PER_XOF } from "@/lib/crowns";
import { formatXof } from "@/lib/format";

const STEPS = [
  {
    title: "Gagnez",
    text: `Chaque ${formatXof(CROWNS_PER_XOF)} réellement payés chez un professionnel partenaire rapportent 1 cochon.`,
  },
  {
    title: "Cumulez",
    text: "Les cochons s'additionnent d'une commande à l'autre, chez tous les partenaires du programme.",
  },
  {
    title: "Échangez",
    text: "Contre une boisson locale, une portion d'akassa ou une boule de piron, sans sortir d'argent.",
  },
];

/** Présentation du programme de fidélité, en troisième position de l'accueil. */
export function LoyaltyProgram() {
  return (
    <section className="u-section" aria-labelledby="roi-cochon-titre">
      <div className="u-container lg:max-w-none">
        <SectionHeading
          fullWidth
          id="roi-cochon-titre"
          title="Le programme Roi cochon"
          intro="Le programme de fidélité de HANLAN récompense chaque commande payée chez un professionnel participant. Les cochons sont des points, jamais de l'argent."
        />

        <p className="mt-[var(--s3)] text-center text-[0.85rem] text-[var(--gris)] xl:hidden">
          <i className="fa-solid fa-arrows-left-right mr-[var(--s1)]" aria-hidden="true" />
          Faites glisser vers la droite ou la gauche pour voir les autres étapes.
        </p>

        {/* Même défilement horizontal que « Professionnels à découvrir » :
            une carte sur téléphone, deux sur tablette, trois sur ordinateur. */}
        <div className="mt-[var(--s5)] flex snap-x snap-mandatory gap-[var(--s4)] overflow-x-auto pb-[var(--s2)]">
          {STEPS.map((step) => (
            <div
              key={step.title}
              className="w-full min-w-0 shrink-0 snap-start sm:w-[calc((100%_-_var(--s4))_/_2)] xl:w-[calc((100%_-_2_*_var(--s4))_/_3)]"
            >
              <div className="card h-full min-w-0 p-[var(--s5)]">
                <h3 className="text-center font-titre text-[1.1rem] font-extrabold text-[var(--gari)]">
                  {step.title}
                </h3>
                <p className="mt-[var(--s2)] text-center text-[0.95rem] text-[var(--gris)]">{step.text}</p>
              </div>
            </div>
          ))}
        </div>

        <p className="mt-[var(--s4)] w-full text-center text-[0.9rem] text-[var(--gris)]">
          Les cochons restent valables {CROWN_VALIDITY_DAYS} jours, se cumulent chez tous les
          partenaires et n'ont aucune valeur monétaire.
        </p>

        <div className="mt-[var(--s5)] flex justify-center">
          <Link to="/couronnes" className="btn btn-gari">
            <i className="fa-solid fa-crown" aria-hidden="true" />
            Découvrir le programme
          </Link>
        </div>
      </div>
    </section>
  );
}
