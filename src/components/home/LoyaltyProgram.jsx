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
          wide
          id="roi-cochon-titre"
          title="Le programme Roi cochon"
          intro="Le programme de fidélité de HANLAN récompense chaque commande payée chez un professionnel participant. Les cochons sont des points, jamais de l'argent."
        />

        <div className="mt-[var(--s5)] flex flex-wrap justify-center gap-[var(--s4)]">
          {STEPS.map((step) => (
            <div
              key={step.title}
              className="card w-full p-[var(--s5)] sm:w-[calc(50%-var(--s4))] lg:w-[calc(33.333%-var(--s4))]"
            >
              <h3 className="text-center font-titre text-[1.1rem] font-extrabold uppercase tracking-[0.04em] text-[var(--gari)]">
                {step.title}
              </h3>
              <p className="mt-[var(--s2)] text-[0.95rem] text-[var(--gris)]">{step.text}</p>
            </div>
          ))}
        </div>

        <p className="mx-auto mt-[var(--s4)] max-w-[640px] text-[0.9rem] text-[var(--gris)]">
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