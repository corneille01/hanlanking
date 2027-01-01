import { createFileRoute, Link } from "@tanstack/react-router";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import ContactForm from "@/components/contact/ContactForm";
import { HanlanTerm } from "@/components/HanlanTerm";

export const Route = createFileRoute("/_site/contact")({
  head: () => ({
    meta: [
      { title: "Contact — HANLAN BÉNIN" },
      {
        name: "description",
        content:
          "Contacter l'équipe HANLAN BÉNIN : question sur la plateforme, référencement d'une activité, signalement d'une fiche ou demande sur une commande.",
      },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <div className="u-container py-[var(--s6)]">
      <Breadcrumbs items={[{ label: "Contact" }]} />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.8rem,4vw,2.4rem)]">
        Contacter <HanlanTerm /> BÉNIN
      </h1>
      <p className="justifie mesure mt-[var(--s2)] text-[var(--gris)]">
        Une question sur la plateforme, une activité à référencer, une fiche à corriger, un problème
        d'accessibilité : écrivez-nous. Chaque message est lu par l'équipe, qui répond à l'adresse
        indiquée.
      </p>

      <div className="mt-[var(--s5)] grid gap-[var(--s5)] lg:grid-cols-[1.3fr_1fr] lg:items-start">
        <ContactForm />

        <aside className="card space-y-[var(--s3)] p-[var(--s4)]">
          <h2 className="font-titre text-[1.15rem]">Autres canaux</h2>
          <p className="text-[0.95rem]">
            <strong>Commande en cours :</strong> écrivez au professionnel depuis la conversation de
            la commande, ou demandez à l'assistant de suivi.
          </p>
          <Link to="/assistant" className="btn btn-outline w-full text-[0.9rem]">
            Ouvrir l'assistant de suivi
          </Link>
          <p className="text-[0.95rem]">
            <strong>Fiche à signaler :</strong> le formulaire de signalement est accessible depuis
            chaque fiche de professionnel.
          </p>
          <Link to="/reclamations" className="btn btn-quiet w-full text-[0.9rem]">
            Réclamations et litiges
          </Link>
          <p className="text-[0.95rem]">
            <strong>Devenir professionnel :</strong> le référencement se fait depuis l'espace
            professionnel, avec vérification de l'activité.
          </p>
          <Link to="/pro" className="btn btn-quiet w-full text-[0.9rem]">
            Référencer mon activité
          </Link>
          <p className="aide">
            Les coordonnées téléphoniques des professionnels ne sont pas publiées : la plateforme ne
            les transmet pas.
          </p>
        </aside>
      </div>
    </div>
  );
}
