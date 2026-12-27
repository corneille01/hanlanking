import { createFileRoute, Link } from "@tanstack/react-router";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const Route = createFileRoute("/_site/a-propos")({
  head: () => ({
    meta: [
      { title: "À propos — HANLAN" },
      {
        name: "description",
        content:
          "HANLAN valorise le hanlan, le porc grillé de Porto-Novo : découvrir les professionnels vérifiés, composer sa commande, suivre sa préparation et faire reconnaître les métiers de la filière.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="u-container py-[var(--s6)]">
      <Breadcrumbs items={[{ label: "À propos" }]} />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.8rem,4vw,2.4rem)]">
        À propos de <span className="hanlan-marque">HANLAN</span>
      </h1>

      <div className="justifie mesure mt-[var(--s4)] space-y-[var(--s3)] text-[var(--gris)]">
        <p>
          <span className="hanlan-marque">HANLAN</span> est une plateforme béninoise consacrée au hanlan, le porc grillé préparé et
          vendu à Porto-Novo, et aux métiers qui l'accompagnent : grilleurs, préparatrices de
          garnitures et de sauces, vendeuses d'accompagnements et de boissons, livreurs. Elle
          rassemble en un même endroit des fiches de professionnels dont l'existence et l'activité
          ont été vérifiées, la carte de chaque maison, les prix en francs CFA et les informations
          pratiques pour s'y rendre.
        </p>
        <p>
          La plateforme sert d'abord les clients : trouver un professionnel proche, comparer les
          cartes, composer précisément une portion de hanlan avec ses garnitures, ses
          accompagnements et ses boissons, puis commander en indiquant qui viendra retirer la
          commande. Chaque commande reçoit une référence et un code de suivi, consultables sans
          compte. Le client suit la préparation, retrouve son code de retrait et échange par
          messagerie interne avec le professionnel, sans que les numéros de téléphone des uns et des
          autres soient publiés. La livraison reste celle du livreur choisi par le client : la
          plateforme ne prélève rien sur ce trajet et ne le facture pas.
        </p>
        <p>
          Elle sert aussi les professionnels de la filière, souvent absents des services de commande
          en ligne : créer une fiche, publier sa carte, gérer son stock et ses horaires, suivre ses
          commandes et construire une réputation par les avis de clients ayant réellement commandé.
          Un programme de fidélité, le Roi cochon, récompense les commandes réglées.
        </p>
        <p>
          La plateforme est conçue et développée par l'équipe du projet HANLAN. Les contenus
          patrimoniaux, le vocabulaire culinaire et les définitions sont rédigés avec des personnes
          ressources de la filière et restent à valider par des locuteurs de Porto-Novo. Les fiches
          marquées « Démo » sont des exemples fictifs, sans valeur contractuelle, et le badge
          « Profil vérifié » atteste d'un contrôle d'existence, jamais d'un contrôle sanitaire.
        </p>
      </div>

      <div className="mt-[var(--s5)] flex flex-wrap justify-center gap-[var(--s3)]">
        <Link to="/vendeurs" className="btn btn-primary">
          Découvrir les professionnels
        </Link>
        <Link to="/hanlan" className="btn btn-outline">
          Comprendre le hanlan
        </Link>
        <Link to="/contact" className="btn btn-quiet">
          Nous écrire
        </Link>
      </div>
    </div>
  );
}