import { createFileRoute, Link } from "@tanstack/react-router";
import { getCrownPublicInfo } from "@/lib/server-fns-crown-info";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SectionHeading } from "@/components/SectionHeading";
import { InfoHint } from "@/components/InfoHint";
import { Image } from "@/components/ui/image";
import { CROWN_ART } from "@/lib/crown-assets";
import { formatXof } from "@/lib/format";

export const Route = createFileRoute("/_site/roi-cochon")({
  loader: () => getCrownPublicInfo(),
  head: () => ({
    meta: [
      { title: "Le programme Roi cochon — HANLAN" },
      {
        name: "description",
        content:
          "Le programme de fidélité HANLAN expliqué simplement : comment gagner des couronnes, à quoi elles correspondent, comment réclamer une récompense et où consulter son solde.",
      },
    ],
  }),
  component: RoiCochonPage,
});

const STEPS = [
  {
    icon: "fa-user-plus",
    title: "Créez votre compte",
    text: "Un compte gratuit suffit. Il garde vos couronnes et votre historique d'un professionnel à l'autre.",
  },
  {
    icon: "fa-utensils",
    title: "Commandez chez un partenaire",
    text: "Chaque professionnel portant le badge Roi cochon alimente le même portefeuille.",
  },
  {
    icon: "fa-crown",
    title: "Cumulez des couronnes",
    text: "Les couronnes sont créditées dès que la commande est réellement réglée, jamais avant.",
  },
  {
    icon: "fa-gift",
    title: "Échangez vos récompenses",
    text: "Choisissez une récompense, présentez votre code chez le professionnel, repartez avec le produit.",
  },
];

function RoiCochonPage() {
  const { perXof, cap, validityMonths, expiryEnabled, costs, isActive } = Route.useLoaderData();

  const rewards = [
    { key: "boisson", label: "Une boisson locale", icon: "fa-bottle-water" },
    { key: "akassa", label: "Une portion d'akassa", icon: "fa-bowl-rice" },
    { key: "piron", label: "Une boule de piron", icon: "fa-circle-dot" },
  ];

  return (
    <div>
      <section className="u-section">
        <div className="u-container text-center">
          <Breadcrumbs items={[{ label: "Le programme Roi cochon" }]} />
          <Image
            src={CROWN_ART.mascot}
            alt="Le Roi cochon, mascotte du programme de fidélité HANLAN"
            fittingType="fit"
            className="mx-auto mt-[var(--s3)] h-[150px] w-[150px] object-contain"
          />
          <h1 className="equilibre mt-[var(--s2)] font-titre text-[clamp(1.6rem,4vw,2.4rem)] font-extrabold uppercase">
            Le programme <span className="hanlan-marque">Roi cochon</span>
          </h1>
          <p className="mesure mx-auto mt-[var(--s3)] text-[var(--gris)]">
            Chaque commande payée chez un professionnel partenaire vous rapporte des couronnes. Elles
            se transforment en boisson, en akassa ou en piron, chez le professionnel qui vous les
            offre. Simple, gratuit, sans carte à présenter.
          </p>
          {isActive ? null : (
            <p className="mx-auto mt-[var(--s3)] max-w-[520px] border border-[var(--erreur)] p-[var(--s3)] text-[0.9rem]">
              Le programme est momentanément suspendu. Vos couronnes restent acquises et reviendront
              dès sa réactivation.
            </p>
          )}
          <div className="mt-[var(--s5)] flex flex-wrap justify-center gap-[var(--s2)]">
            <Link to="/couronnes" className="btn btn-primary">
              Voir mon solde
            </Link>
            <Link to="/vendeurs" className="btn btn-outline">
              Commander chez un partenaire
            </Link>
          </div>
        </div>
      </section>

      <div className="border-y border-[var(--filet)] bg-[var(--cendre-3)]">
        <section className="u-section">
          <div className="u-container">
            <SectionHeading
              title="Comment ça marche"
              intro="Quatre étapes, aucune condition d'achat minimum pour commencer."
            />
            <ol className="mt-[var(--s5)] grid gap-[var(--s5)] sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => (
                <li key={step.title} className="flex flex-col items-center text-center">
                  <span className="forme-ronde flex h-[52px] w-[52px] items-center justify-center bg-[var(--kpete)] text-[1.15rem] text-[var(--sur-kpete)]">
                    <i className={`fa-solid ${step.icon}`} aria-hidden="true" />
                  </span>
                  <h3 className="mt-[var(--s3)] font-titre text-[0.98rem] uppercase">
                    {index + 1}. {step.title}
                  </h3>
                  <p className="justifie mt-[var(--s2)] text-[0.92rem] text-[var(--gris)]">
                    {step.text}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>

      <section className="u-section">
        <div className="u-container grid gap-[var(--s5)] lg:grid-cols-2">
          <div className="card p-[var(--s5)]">
            <h2 className="flex items-center justify-center gap-[var(--s2)] font-titre text-[1.15rem]">
              Comment gagner des couronnes
              <InfoHint label="Comment les couronnes sont calculées">
                Le calcul est fait sur les produits payés, hors frais de livraison et hors
                récompenses déjà offertes. Aucun arrondi à la baisse.
              </InfoHint>
            </h2>
            <p className="justifie mt-[var(--s3)] text-[var(--gris)]">
              <strong className="text-[var(--charbon)]">{formatXof(perXof)} d'achats = 1 couronne.</strong>{" "}
              Le calcul se fait sur le montant réellement payé, chez n'importe quel professionnel
              partenaire, et le portefeuille est commun à toute la plateforme.
            </p>
            <ul className="mt-[var(--s3)] space-y-[var(--s2)] text-[0.92rem] text-[var(--gris)]">
              <li className="flex items-center justify-between gap-[var(--s3)] border-b border-[var(--filet)] pb-[var(--s2)]">
                <span>{formatXof(perXof * 3)} d'achats</span>
                <strong className="text-[var(--charbon)]">3 couronnes</strong>
              </li>
              <li className="flex items-center justify-between gap-[var(--s3)] border-b border-[var(--filet)] pb-[var(--s2)]">
                <span>{formatXof(perXof * 10)} d'achats</span>
                <strong className="text-[var(--charbon)]">10 couronnes</strong>
              </li>
              <li className="flex items-center justify-between gap-[var(--s3)]">
                <span>{formatXof(perXof * 25)} d'achats</span>
                <strong className="text-[var(--charbon)]">25 couronnes</strong>
              </li>
            </ul>
          </div>

          <div className="card p-[var(--s5)]">
            <h2 className="flex items-center justify-center gap-[var(--s2)] font-titre text-[1.15rem]">
              À quoi correspondent les couronnes
              <InfoHint label="Pourquoi les coûts diffèrent">
                Le nombre de couronnes par récompense est fixé par HANLAN, pas par le professionnel :
                le même code vaut le même produit partout.
              </InfoHint>
            </h2>
            <ul className="mt-[var(--s3)] space-y-[var(--s3)]">
              {rewards.map((reward) => (
                <li key={reward.key} className="flex items-center justify-between gap-[var(--s3)]">
                  <span className="flex items-center gap-[var(--s2)] text-[0.95rem]">
                    <i className={`fa-solid ${reward.icon} text-[var(--kpete)]`} aria-hidden="true" />
                    {reward.label}
                  </span>
                  <span className="text-end">
                    <strong className="block text-[var(--charbon)]">{costs[reward.key]} couronnes</strong>
                    <span className="text-[0.78rem] text-[var(--gris)]">
                      ≈ {formatXof(costs[reward.key] * perXof)} d'achats
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="border-y border-[var(--filet)] bg-[var(--cendre-3)]">
        <section className="u-section">
          <div className="u-container">
            <SectionHeading
              title="Utiliser une récompense"
              intro="Trois gestes, chez le professionnel qui propose la récompense."
            />
            <ol className="mt-[var(--s5)] grid gap-[var(--s4)] md:grid-cols-3">
              <li className="card p-[var(--s4)] text-center">
                <strong className="font-titre text-[0.95rem] uppercase">1. Choisissez</strong>
                <p className="justifie mt-[var(--s2)] text-[0.92rem] text-[var(--gris)]">
                  Depuis votre page Roi cochon, sélectionnez la récompense disponible près de chez
                  vous.
                </p>
              </li>
              <li className="card p-[var(--s4)] text-center">
                <strong className="font-titre text-[0.95rem] uppercase">2. Recevez un code</strong>
                <p className="justifie mt-[var(--s2)] text-[0.92rem] text-[var(--gris)]">
                  Un code court est créé pour vous. Il est valable une seule fois et pendant la
                  durée indiquée.
                </p>
              </li>
              <li className="card p-[var(--s4)] text-center">
                <strong className="font-titre text-[0.95rem] uppercase">3. Présentez-le</strong>
                <p className="justifie mt-[var(--s2)] text-[0.92rem] text-[var(--gris)]">
                  Le professionnel saisit le code et vous remet le produit. Vos couronnes sont
                  débitées au même moment.
                </p>
              </li>
            </ol>
          </div>
        </section>
      </div>

      <section className="u-section">
        <div className="u-container grid gap-[var(--s5)] lg:grid-cols-[1.1fr_1fr]">
          <div>
            <SectionHeading title="Les conditions, sans surprise" />
            <ul className="mt-[var(--s4)] space-y-[var(--s3)] text-[0.95rem] text-[var(--gris)]">
              <li className="flex gap-[var(--s2)]">
                <i className="fa-solid fa-check mt-[6px] text-[var(--piment)]" aria-hidden="true" />
                <span>
                  Les couronnes sont créditées après une commande <strong>réellement payée</strong>{" "}
                  et annulées si la commande est annulée.
                </span>
              </li>
              <li className="flex gap-[var(--s2)]">
                <i className="fa-solid fa-check mt-[6px] text-[var(--piment)]" aria-hidden="true" />
                <span>
                  Elles restent valables <strong>{validityMonths} mois</strong>
                  {expiryEnabled ? " : les plus anciennes sont utilisées en premier." : "."}
                </span>
              </li>
              <li className="flex gap-[var(--s2)]">
                <i className="fa-solid fa-check mt-[6px] text-[var(--piment)]" aria-hidden="true" />
                <span>
                  Le portefeuille est plafonné à <strong>{cap} couronnes</strong> : au-delà, les
                  commandes restent possibles mais ne rapportent plus.
                </span>
              </li>
              <li className="flex gap-[var(--s2)]">
                <i className="fa-solid fa-check mt-[6px] text-[var(--piment)]" aria-hidden="true" />
                <span>
                  Aucune valeur monétaire : les couronnes ne s'échangent jamais contre des francs
                  CFA, ne se revendent pas et ne se transfèrent pas.
                </span>
              </li>
              <li className="flex gap-[var(--s2)]">
                <i className="fa-solid fa-check mt-[6px] text-[var(--piment)]" aria-hidden="true" />
                <span>
                  Chaque récompense est servie dans la limite du quota réservé par le professionnel :
                  une offre épuisée peut revenir plus tard.
                </span>
              </li>
            </ul>
          </div>

          <div className="card p-[var(--s5)] text-center">
            <Image
              src={CROWN_ART.wallet}
              alt=""
              fittingType="fit"
              className="mx-auto h-[70px] w-[70px] object-contain"
            />
            <h2 className="mt-[var(--s2)] font-titre text-[1.05rem]">Consulter son solde</h2>
            <p className="justifie mt-[var(--s2)] text-[0.92rem] text-[var(--gris)]">
              Votre solde, les couronnes qui expirent bientôt et l'historique complet de vos gains et
              utilisations sont sur la page Roi cochon de votre compte.
            </p>
            <div className="mt-[var(--s4)] flex flex-wrap justify-center gap-[var(--s2)]">
              <Link to="/couronnes" className="btn btn-primary">
                Mon solde et mon historique
              </Link>
              <Link to="/vendeurs" className="btn btn-outline">
                Voir les partenaires
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}