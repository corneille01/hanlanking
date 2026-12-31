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
      <div className="u-container lg:max-w-none">
        <SectionHeading
          fullWidth
          id="etapes-titre"
          title="Commander en trois gestes"
          intro="Un parcours pensé pour un téléphone, sur un réseau modeste, avec des boutons assez grands pour être touchés sans hésiter."
        />

        <p className="mt-[var(--s3)] text-center text-[0.85rem] text-[var(--gris)] xl:hidden">
          <i className="fa-solid fa-arrows-left-right mr-[var(--s1)]" aria-hidden="true" />
          Faites glisser vers la droite ou la gauche pour voir les autres étapes.
        </p>

        <ol className="mt-[var(--s5)] flex snap-x snap-mandatory gap-[var(--s4)] overflow-x-auto pb-[var(--s2)]">
          {STEPS.map((step) => (
            <li
              key={step.n}
              className="flex w-full min-w-0 shrink-0 snap-start flex-col items-center border-t-2 border-[var(--kpete)] pt-[var(--s4)] text-center sm:w-[calc((100%_-_var(--s4))_/_2)] xl:w-[calc((100%_-_2_*_var(--s4))_/_3)]"
            >
              <span className="forme-ronde flex h-[52px] w-[52px] items-center justify-center bg-[var(--kpete)] font-titre text-[1.35rem] font-extrabold leading-none text-[var(--sur-kpete)]">
                {step.n}
              </span>
              <h3 className="mt-[var(--s3)] font-titre text-[1.05rem] uppercase">{step.title}</h3>
              <p className="mt-[var(--s2)] w-full text-[0.98rem] text-[var(--gris)]">
                {step.text}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
