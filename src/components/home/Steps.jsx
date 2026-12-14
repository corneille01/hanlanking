import { SectionHeading } from "@/components/SectionHeading";

const STEPS = [
  {
    n: "1",
    title: "Choisissez le mode de réception",
    text: "Retrait ou livraison. Le reste du parcours s'adapte : champs, filtres et frais.",
  },
  {
    n: "2",
    title: "Composez votre portion",
    text: "Portions de viande, accompagnements, sauce et piment : chaque vendeur règle sa propre carte.",
  },
  {
    n: "3",
    title: "Retirez avec votre code",
    text: "Un code à usage unique, partageable avec un proche ou un livreur que vous avez choisi.",
  },
];

export function Steps() {
  return (
    <section className="u-section" aria-labelledby="etapes-titre">
      <div className="u-container">
        <SectionHeading
          id="etapes-titre"
          title="Commander en trois gestes"
          intro="Un parcours pensé pour un téléphone, sur un réseau modeste, avec des boutons assez grands pour être touchés sans hésiter."
        />
        <ol className="mt-[var(--s5)] grid gap-[var(--s5)] md:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step.n} className="border-t-2 border-[var(--kpete)] pt-[var(--s4)]">
              <span className="font-titre text-[2rem] font-extrabold leading-none text-[var(--kpete)]">
                {step.n}
              </span>
              <h3 className="mt-[var(--s2)] font-titre text-[1.15rem]">{step.title}</h3>
              <p className="mt-[var(--s2)] text-[0.98rem] text-[var(--gris)]">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}