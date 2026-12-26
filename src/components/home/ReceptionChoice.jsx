import { Link } from "@tanstack/react-router";
import { Image } from "@/components/ui/image";
import { SectionHeading } from "@/components/SectionHeading";

const CHOICES = [
  {
    mode: "retrait",
    title: "Retirer chez un professionnel",
    text: "Vous composez, vous réglez au retrait, vous recevez un code à usage unique. Aucune adresse de domicile demandée.",
    cta: "Choisir le retrait",
    image:
      "https://media.base44.com/images/public/6b1f47313396fd1eadc954e3/00174a4b5aadfb270cedd885d3d82e19_generated_image.png",
    alt: "Cour de restaurant avec tables en bois prêtes à accueillir les clients",
  },
  {
    mode: "livraison",
    title: "Me faire livrer",
    text: "Vous envoyez votre propre livreur : le professionnel lui remet la commande contre votre code de retrait. Aucun frais de livraison n'est prélevé par la plateforme.",
    cta: "Choisir la livraison",
    image:
      "https://media.base44.com/images/public/6b1f47313396fd1eadc954e3/a396b2434856e50b35833a039609aaa1_generated_image.png",
    alt: "Kiosque de grillade éclairé le soir, en bord de route",
  },
];

export function ReceptionChoice() {
  return (
    <section className="u-section" aria-labelledby="reception-titre">
      <div className="u-container">
        <SectionHeading
          id="reception-titre"
          title="Comment souhaitez-vous recevoir votre commande ?"
          intro="Ce choix est demandé en premier : il détermine les professionnels disponibles, les frais et les informations à renseigner."
        />
        <div className="mt-[var(--s5)] grid gap-[var(--s4)] md:grid-cols-2">
          {CHOICES.map((choice) => (
            <Link
              key={choice.mode}
              to="/vendeurs"
              search={{ mode: choice.mode }}
              className="group card flex flex-col overflow-hidden"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-[var(--cendre-2)]">
                <Image
                  src={choice.image}
                  alt={choice.alt}
                  fittingType="fill"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col items-center p-[var(--s5)] text-center">
                <h3 className="font-titre text-[1.3rem]">{choice.title}</h3>
                <p className="mt-[var(--s2)] text-[0.98rem] text-[var(--gris)]">{choice.text}</p>
                <span className="mt-[var(--s4)] inline-flex items-center gap-[var(--s2)] font-bold text-[var(--kpete)]">
                  {choice.cta}
                  <i className="fa-solid fa-arrow-right text-[0.8em]" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}