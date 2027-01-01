import { createFileRoute, Link } from "@tanstack/react-router";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SectionHeading } from "@/components/SectionHeading";
import { Image } from "@/components/ui/image";
import { HanlanText } from "@/components/HanlanTerm";

export const Route = createFileRoute("/_site/a-propos")({
  head: () => ({
    meta: [
      { title: "À propos — HANLAN" },
      {
        name: "description",
        content:
          "HANLAN réunit les professionnels du porc grillé de Porto-Novo : découvrir les spécialités, composer sa portion, retirer sur place ou se faire livrer.",
      },
    ],
  }),
  component: AboutPage,
});

const PILIERS = [
  {
    icon: "fa-fire-flame-curved",
    title: "Les professionnels d'abord",
    text: "Grilleurs, préparatrices de garnitures et de sauces, vendeuses d'accompagnements et de boissons, livreurs : chaque fiche décrit un savoir-faire réel, une carte et des prix en francs CFA.",
  },
  {
    icon: "fa-basket-shopping",
    title: "Une commande simple",
    text: "Vous composez votre portion comme au comptoir, vous choisissez le retrait ou la remise à votre livreur, et vous payez en ligne. Le professionnel n'est prévenu qu'une fois le paiement confirmé.",
  },
  {
    icon: "fa-comments",
    title: "Une conversation directe",
    text: "Un code de suivi, une messagerie interne et un suivi de préparation : vous échangez avec le professionnel sans jamais publier son numéro de téléphone.",
  },
];

const SPECIALITES = [
  { name: "HANLAN", detail: "Le porc grillé à la braise, découpé et servi chaud." },
  { name: "Flè guy", detail: "La cuisson et le tour de main qui donnent le goût du hanlan." },
  { name: "Kpètè", detail: "La sauce dont chaque vendeur déclare la composition." },
  { name: "Akassa et piron", detail: "Les accompagnements qui complètent la portion." },
];

function AboutPage() {
  return (
    <HanlanText>
      <div>
      <section className="u-section">
        <div className="u-container">
          <Breadcrumbs items={[{ label: "À propos" }]} />
          <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.8rem,4vw,2.6rem)] font-extrabold uppercase">
            HANLAN, la braise qui rassemble
          </h1>
          <p className="mesure mx-auto mt-[var(--s3)] text-[var(--gris)]">
            HANLAN est la plateforme qui réunit les professionnels du porc grillé de Porto-Novo et
            des environs. Notre objectif est simple : rendre visible un savoir-faire quotidien, et
            permettre à chacun de commander sa portion sans se déplacer au hasard.
          </p>
        </div>
      </section>

      <div className="border-y border-[var(--filet)] bg-[var(--cendre-3)]">
        <section className="u-section">
          <div className="u-container">
            <SectionHeading
              title="Ce que nous faisons"
              intro="Une place de marché locale, pensée pour un téléphone et pour un réseau modeste."
            />
            <div className="mt-[var(--s5)] grid gap-[var(--s4)] md:grid-cols-3">
              {PILIERS.map((piler) => (
                <article key={piler.title} className="card p-[var(--s4)] text-center">
                  <span className="forme-ronde mx-auto flex h-[48px] w-[48px] items-center justify-center bg-[var(--kpete)] text-[1.05rem] text-[var(--sur-kpete)]">
                    <i className={`fa-solid ${piler.icon}`} aria-hidden="true" />
                  </span>
                  <h3 className="mt-[var(--s3)] font-titre text-[0.95rem] uppercase">{piler.title}</h3>
                  <p className="justifie mt-[var(--s2)] text-[0.92rem] text-[var(--gris)]">
                    {piler.text}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </div>

      <section className="u-section">
        <div className="u-container grid items-center gap-[var(--s6)] lg:grid-cols-[1fr_1fr]">
          <div className="justifie space-y-[var(--s3)] text-[var(--gris)]">
            <h2 className="font-titre text-[clamp(1.2rem,2.4vw,1.65rem)] uppercase">
              Deux noms, une même tradition
            </h2>
            <p>
              HANLAN désigne le porc grillé et les métiers qui l'accompagnent : la braise, la découpe,
              les garnitures, les sauces et les accompagnements.{" "}
              <strong className="text-[var(--charbon)]">Flè guy</strong> renvoie à la
              cuisson elle-même, au tour de main et au feu. Ces deux appellations locales sont notre
              point de départ : elles sont employées ici comme elles le sont dans la rue, sans les
              dénaturer.
            </p>
            <p>
              Nous ne revendiquons aucune exclusivité d'origine et nous ne délivrons aucun avis
              sanitaire. Le badge « Profil vérifié » atteste d'un contrôle d'existence et de
              coordonnées, jamais d'un contrôle d'hygiène. Les fiches marquées « Démo » sont des
              exemples de démonstration.
            </p>
          </div>
          <div className="aspect-[4/3] overflow-hidden bg-[var(--cendre-2)]">
            <Image
              src="https://media.base44.com/images/public/6b1f47313396fd1eadc954e3/8266831e0117a34d0db508810df2cc01_generated_image.png"
              alt="Rue de Porto-Novo à l'heure dorée, façades colorées et activité de marché"
              fittingType="fill"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      <div className="border-y border-[var(--filet)] bg-[var(--cendre-3)]">
        <section className="u-section">
          <div className="u-container">
            <SectionHeading
              title="Les spécialités"
              intro="Chaque professionnel règle sa propre carte : les prix et les compositions lui appartiennent."
            />
            <ul className="mt-[var(--s5)] grid gap-[var(--s3)] sm:grid-cols-2 lg:grid-cols-4">
              {SPECIALITES.map((item) => (
                <li key={item.name} className="card p-[var(--s4)] text-center">
                  <h3 className="font-titre text-[0.95rem] uppercase">{item.name}</h3>
                  <p className="justifie mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
                    {item.detail}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <section className="u-section">
        <div className="u-container">
          <SectionHeading
            title="Commander, retirer, se faire livrer"
            intro="Trois étapes, sans compte obligatoire pour consulter l'annuaire."
          />
          <ol className="mt-[var(--s5)] grid gap-[var(--s4)] md:grid-cols-3">
            <li className="card p-[var(--s4)] text-center">
              <strong className="font-titre text-[0.95rem] uppercase">1. Choisir</strong>
              <p className="justifie mt-[var(--s2)] text-[0.92rem] text-[var(--gris)]">
                Filtrez par ville, quartier ou catégorie, comparez les cartes et les prix affichés.
              </p>
            </li>
            <li className="card p-[var(--s4)] text-center">
              <strong className="font-titre text-[0.95rem] uppercase">2. Composer</strong>
              <p className="justifie mt-[var(--s2)] text-[0.92rem] text-[var(--gris)]">
                Portion, garnitures, accompagnements et boissons : le total se met à jour avant de
                payer.
              </p>
            </li>
            <li className="card p-[var(--s4)] text-center">
              <strong className="font-titre text-[0.95rem] uppercase">3. Payer et suivre</strong>
              <p className="justifie mt-[var(--s2)] text-[0.92rem] text-[var(--gris)]">
                Paiement par carte ou Mobile Money. Après confirmation, la commande part au
                professionnel et vous suivez sa préparation avec un code de retrait.
              </p>
            </li>
          </ol>
          <p className="aide mx-auto mt-[var(--s4)] max-w-[640px]">
            La livraison est assurée par le livreur que vous mandatez : la plateforme ne prélève
            aucun frais sur ce trajet. Le retrait sur place se fait avec un code unique, partageable
            avec la personne que vous envoyez.
          </p>
        </div>
      </section>

      <div className="border-y border-[var(--filet)] bg-[var(--cendre-3)]">
        <section className="u-section">
          <div className="u-container text-center">
            <h2 className="font-titre text-[clamp(1.2rem,2.4vw,1.65rem)] uppercase">
              Vous êtes professionnel ?
            </h2>
            <p className="mesure mx-auto mt-[var(--s2)] text-[var(--gris)]">
              Publiez votre carte, gérez vos stocks et vos horaires, recevez vos commandes et
              construisez votre réputation avec les avis de vos clients. Le programme de fidélité
              Roi cochon est facultatif et récompense vos clients fidèles.
            </p>
            <div className="mt-[var(--s4)] flex flex-wrap justify-center gap-[var(--s2)]">
              <Link to="/pro" className="btn btn-primary">
                Enregistrer mon point de vente
              </Link>
              <Link to="/vendeurs" className="btn btn-outline">
                Découvrir les professionnels
              </Link>
              <Link to="/contact" className="btn btn-quiet">
                Nous écrire
              </Link>
            </div>
          </div>
        </section>
      </div>
      </div>
    </HanlanText>
  );
}
