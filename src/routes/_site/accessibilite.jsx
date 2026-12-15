import { createFileRoute, Link } from "@tanstack/react-router";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const Route = createFileRoute("/_site/accessibilite")({
  head: () => ({
    meta: [
      { title: "Accessibilité — HANLAN BÉNIN" },
      {
        name: "description",
        content:
          "Engagement d'accessibilité de la plateforme HANLAN BÉNIN : cible WCAG 2.2 AA, mesures mises en œuvre et limites connues.",
      },
    ],
  }),
  component: AccessibilityPage,
});

const MESURES = [
  "Structure sémantique : titres hiérarchisés, listes, champs étiquetés, fil d'Ariane.",
  "Cible tactile minimale de 48 px et focus visible sur tous les contrôles.",
  "Contraste de texte élevé (charbon sur cendre) et information jamais portée par la couleur seule.",
  "Une seule animation d'identité, la pulsation de la braise, désactivée si l'utilisateur réduit les animations.",
  "Aucun son automatique, aucune lecture vidéo imposée.",
  "Navigation clavier complète, lien d'évitement vers le contenu principal.",
  "Mise en page utilisable à 320 px de large et au zoom 200 %.",
];

function AccessibilityPage() {
  return (
    <div className="u-container justifie py-[var(--s6)]">
      <Breadcrumbs items={[{ label: "Accessibilité" }]} />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.9rem,4.4vw,2.8rem)]">Accessibilité</h1>
      <p className="mesure mt-[var(--s4)] text-[var(--gris)]">
        L'accessibilité est une exigence de conception, pas une option. La cible est le niveau AA des
        règles WCAG 2.2 sur l'ensemble des parcours : recherche, fiche, panier, commande, espace
        professionnel et administration.
      </p>

      <section className="mt-[var(--s6)]" aria-labelledby="mesures-titre">
        <h2 id="mesures-titre" className="font-titre text-[1.4rem]">
          Ce qui est mis en œuvre
        </h2>
        <ul className="mt-[var(--s4)] space-y-[var(--s2)]">
          {MESURES.map((mesure) => (
            <li key={mesure} className="flex gap-[var(--s3)] border-b border-[var(--filet)] pb-[var(--s2)]">
              <i className="fa-solid fa-check mt-[6px] text-[var(--piment)]" aria-hidden="true" />
              <span>{mesure}</span>
            </li>
          ))}
        </ul>
      </section>

      <section id="declaration" className="mt-[var(--s6)] border border-[var(--filet)] p-[var(--s5)]">
        <h2 className="font-titre text-[1.3rem]">Déclaration et limites connues</h2>
        <p className="mt-[var(--s3)] text-[var(--gris)]">
          Cette page tient lieu de déclaration provisoire pendant la construction de la plateforme.
          Elle n'a pas encore été auditée par un tiers indépendant.
        </p>
        <ul className="mt-[var(--s3)] space-y-[var(--s2)] text-[0.95rem] text-[var(--gris)]">
          <li>Un audit externe est requis avant la mise en production.</li>
          <li>
            Les tests avec des utilisateurs en situation de handicap (lecteurs d'écran mobiles, zoom
            fort, mobilité réduite) restent à conduire.
          </li>
          <li>
            Les vidéos de présentation des professionnels ne sont pas encore publiées ; leurs
            sous-titres et leur narration devront être vérifiés avant diffusion.
          </li>
          <li>Le canal de contact dédié à l'accessibilité sera publié avant l'ouverture au public.</li>
        </ul>
      </section>

      <section className="mt-[var(--s6)]">
        <h2 className="font-titre text-[1.3rem]">Accessibilité des lieux de retrait</h2>
        <p className="mesure mt-[var(--s3)] text-[var(--gris)]">
          Chaque fiche peut porter un bloc « Accessibilité du lieu », déclaré par le professionnel :
          entrée de plain-pied, rampe, largeur de passage, comptoir accessible, sol stable. La mention
          « vérifiée » n'apparaît qu'après une visite d'un contrôleur ; sinon, elle est présentée comme
          déclarée.
        </p>
        <Link to="/vendeurs" search={{ accessible: true }} className="btn btn-outline mt-[var(--s4)]">
          Voir les fiches à accès facile
        </Link>
      </section>
    </div>
  );
}