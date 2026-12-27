import { createFileRoute } from "@tanstack/react-router";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const Route = createFileRoute("/_site/mentions-legales")({
  head: () => ({
    meta: [
      { title: "Mentions légales et données personnelles — HANLAN BÉNIN" },
      {
        name: "description",
        content:
          "Éditeur, hébergement, données personnelles et limites de responsabilité de la plateforme HANLAN BÉNIN.",
      },
    ],
  }),
  component: LegalPage,
});

function LegalPage() {
  return (
    <div className="u-container justifie py-[var(--s6)]">
      <Breadcrumbs items={[{ label: "Mentions légales" }]} />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.9rem,4.4vw,2.8rem)]">
        Mentions légales et données personnelles
      </h1>
      <p className="mesure mt-[var(--s4)] border border-[var(--gari)] bg-[var(--surface)] p-[var(--s4)] text-[0.95rem]">
        <strong>Document provisoire.</strong> Ces mentions doivent être validées par un conseil
        compétent au regard du droit béninois applicable avant toute mise en production. Les
        informations non encore arrêtées sont signalées « à compléter ».
      </p>

      <div className="mt-[var(--s6)] grid gap-[var(--s6)] lg:grid-cols-2">
        <section>
          <h2 className="font-titre text-[1.3rem]">Éditeur de la plateforme</h2>
          <dl className="mt-[var(--s3)] space-y-[var(--s2)] text-[0.95rem]">
            <div>
              <dt className="font-bold">Structure juridique</dt>
              <dd className="text-[var(--gris)]">À compléter avant publication.</dd>
            </div>
            <div>
              <dt className="font-bold">Responsable de publication</dt>
              <dd className="text-[var(--gris)]">À compléter avant publication.</dd>
            </div>
            <div>
              <dt className="font-bold">Contact officiel</dt>
              <dd className="text-[var(--gris)]">
                Le canal de contact sera publié avant l'ouverture au public.
              </dd>
            </div>
            <div>
              <dt className="font-bold">Hébergement</dt>
              <dd className="text-[var(--gris)]">
                Plateforme Base44 (infrastructure Cloudflare). Les conditions et la localisation du
                traitement doivent être documentées et validées.
              </dd>
            </div>
          </dl>
        </section>

        <section>
          <h2 className="font-titre text-[1.3rem]">Données personnelles</h2>
          <ul className="mt-[var(--s3)] space-y-[var(--s2)] text-[0.95rem] text-[var(--gris)]">
            <li>
              <strong className="text-[var(--charbon)]">Compte :</strong> adresse électronique et nom,
              pour permettre la connexion et la gestion d'un profil professionnel.
            </li>
            <li>
              <strong className="text-[var(--charbon)]">Commande :</strong> nom, téléphone, quartier et
              repère de livraison, conservés pour l'exécution de la commande.
            </li>
            <li>
              <strong className="text-[var(--charbon)]">Signalement :</strong> message et contact
              facultatif, pour traiter la demande.
            </li>
            <li>
              Aucune donnée de carte bancaire, aucun code de paiement mobile et aucun code confidentiel
              ne sont collectés par la plateforme.
            </li>
            <li>
              Les données sont conservées le temps nécessaire au traitement de la commande, puis
              archivées pour la durée légale applicable. Une demande de suppression peut être
              formulée à tout moment.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="font-titre text-[1.3rem]">Vos droits</h2>
          <p className="mt-[var(--s3)] text-[0.95rem] text-[var(--gris)]">
            L'accès, la rectification, l'opposition et la suppression de vos données peuvent être
            demandés à tout moment. Une demande peut être formulée via la page de contact ou le
            signalement d'une fiche ; elle est traitée dans les meilleurs délais.
          </p>
        </section>

        <section>
          <h2 className="font-titre text-[1.3rem]">Cookies et mesure d'audience</h2>
          <p className="mt-[var(--s3)] text-[0.95rem] text-[var(--gris)]">
            La plateforme ne dépose aucun traceur publicitaire. Le panier est conservé localement dans
            votre navigateur pour ne pas le perdre entre deux pages. Toute mesure d'audience ajoutée
            ultérieurement devra faire l'objet d'une information et, le cas échéant, d'un consentement.
          </p>
        </section>

        <section>
          <h2 className="font-titre text-[1.3rem]">Responsabilité</h2>
          <p className="mt-[var(--s3)] text-[0.95rem] text-[var(--gris)]">
            La plateforme met en relation des clients et des professionnels. Elle ne délivre aucune
            certification sanitaire, ne contrôle pas les denrées et ne se substitue pas aux autorités
            compétentes. Les prix, horaires et disponibilités affichés sont déclarés par les
            professionnels et datés ; ils sont confirmés au moment de la commande.
          </p>
        </section>

        <section>
          <h2 className="font-titre text-[1.3rem]">Propriété intellectuelle</h2>
          <p className="mt-[var(--s3)] text-[0.95rem] text-[var(--gris)]">
            Les photographies publiées doivent disposer d'une autorisation et d'un crédit. Les contenus
            patrimoniaux sont publiés avec leur statut de validation et ne peuvent pas être réutilisés
            sans mention de la source.
          </p>
        </section>
      </div>
    </div>
  );
}