import { Link } from "@tanstack/react-router";
import { HanlanTerm } from "@/components/HanlanTerm";

const OCCASIONS = [
  "un anniversaire",
  "une fête de famille",
  "un remerciement",
  "un repas partagé entre amis",
];

/** Offrir une commande : le bénéficiaire retire avec son propre code. */
export function GiftIdea() {
  return (
    <section className="u-section" aria-labelledby="cadeau-titre">
      <div className="u-container">
        <div className="card mx-auto max-w-[760px] p-[var(--s5)]">
          <h2 id="cadeau-titre" className="font-titre text-[clamp(1.25rem,3vw,1.7rem)] font-extrabold">
            Offrir du <HanlanTerm /> à un proche
          </h2>
          <p className="mt-[var(--s3)] text-[0.98rem] text-[var(--gris)]">
            Pour {OCCASIONS.slice(0, 3).join(", ")} ou simplement pour faire plaisir : composez la
            commande, indiquez le nom et le numéro du bénéficiaire, et transmettez-lui son code de
            retrait. C'est lui qui se présente chez le professionnel, sans créer de compte.
          </p>
          <p className="mt-[var(--s2)] text-[0.98rem] text-[var(--gris)]">
            Vous pouvez y joindre un message : il accompagne le code envoyé par WhatsApp.
          </p>
          <div className="mt-[var(--s5)] flex justify-center">
            <Link to="/commande" className="btn btn-primary">
              <i className="fa-solid fa-gift" aria-hidden="true" />
              Offrir une commande
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
