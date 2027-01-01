import { createFileRoute, Link } from "@tanstack/react-router";
import { getCrownProgram } from "@/lib/server-fns-crowns";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { HanlanText } from "@/components/HanlanTerm";
import { Image } from "@/components/ui/image";
import { CrownBalance } from "@/components/crowns/CrownBalance";
import { CrownProgress } from "@/components/crowns/CrownProgress";
import { CrownRewards } from "@/components/crowns/CrownRewards";
import { ClaimList } from "@/components/crowns/ClaimList";
import { CrownHistory } from "@/components/crowns/CrownHistory";
import { CrownExplainer } from "@/components/crowns/CrownExplainer";
import { CROWN_ART } from "@/lib/crown-assets";
import { formatCochons } from "@/lib/crowns";
import { BRAND } from "@/lib/brand";

/** La pastille HANLAN, mascotte du programme Roi cochon. */
const PIG_URL = BRAND.ROUND;

export const Route = createFileRoute("/_authed/couronnes")({
  loader: () => getCrownProgram(),
  head: () => ({
    meta: [
      { title: "Mon Roi cochon — HANLAN" },
      {
        name: "description",
        content:
          "Cumulez des cochons à chaque commande chez les professionnels du HANLAN et échangez-les contre une boisson locale, une portion d'akassa ou une boule de piron.",
      },
    ],
  }),
  component: CrownsPage,
});

function CrownsPage() {
  const {
    balance,
    claims,
    entries,
    expired,
    offers,
    costs,
    expiring,
    rules,
    next_expiry,
    active,
    progress,
  } = Route.useLoaderData();

  const soonest = expiring?.length
    ? expiring.reduce((first, lot) => (lot.days_left < first.days_left ? lot : first), expiring[0])
    : null;

  return (
    <div className="mx-auto w-full max-w-[900px] px-[var(--s4)] py-[var(--s6)] text-center">
      <Breadcrumbs
        items={[{ label: "Mon compte", to: "/compte" }, { label: "Mon Roi cochon" }]}
      />

      <h1 className="equilibre mt-[var(--s3)] font-titre text-[clamp(1.7rem,4vw,2.3rem)]">
        Mon <span className="hanlan-marque">Roi cochon</span>
      </h1>
      <p className="justifie mesure mx-auto mt-[var(--s2)] text-[var(--gris)]">
        <HanlanText>Le programme de fidélité collectif du hanlan, porté par le Roi cochon.</HanlanText>{" "}
        {rules.per_xof}{" "}
        FCFA de produits payés donnent 1 cochon, sans minimum d'achat et sans arrondi à la baisse.
        Tous les professionnels participants alimentent un seul portefeuille, plafonné à{" "}
        {formatCochons(rules.cap)} cochons. Chaque cochon gagné est valable{" "}
        {rules.validity_days} jours à compter de sa date d'attribution.
      </p>

      {/* Le programme est expliqué avant le solde : le client comprend ce qu'il
          regarde, et les taux affichés viennent des réglages réels. */}
      <div className="mt-[var(--s5)] border-y border-[var(--filet)] py-[var(--s5)]">
        <CrownExplainer />
      </div>

      <h2 className="mt-[var(--s5)] font-titre text-[1.2rem]">Mon solde</h2>
      <div className="mt-[var(--s4)]">
        <CrownBalance
          balance={balance}
          cap={rules.cap}
          expiresAt={next_expiry}
          expired={false}
        />
      </div>

      {active === false ? (
        <p className="mt-[var(--s3)] border border-[var(--erreur)] p-[var(--s3)] text-[0.9rem]">
          <i className="fa-solid fa-circle-pause mr-[var(--s2)]" aria-hidden="true" />
          Le programme est momentanément suspendu : vos cochons restent acquis, les réclamations
          sont fermées jusqu'à sa réactivation.
        </p>
      ) : null}

      {soonest ? (
        <p className="mt-[var(--s3)] border border-[var(--gari)] p-[var(--s3)] text-[0.9rem]">
          <i className="fa-solid fa-hourglass-half mr-[var(--s2)]" aria-hidden="true" />
          {formatCochons(soonest.remaining)} cochon(s) expirent dans {soonest.days_left} jour(s).
          Utilisez-les avant cette date.
        </p>
      ) : null}

      <CrownProgress progress={progress} />

      <div id="recompenses" className="mt-[var(--s6)] scroll-mt-[84px]">
        <CrownRewards offers={offers} balance={balance} costs={costs} expired={false} />
      </div>

      <section className="mt-[var(--s7)]">
        <h2 className="flex items-center justify-center gap-[var(--s2)] font-titre text-[1.4rem]">
          <Image
            src={CROWN_ART.notification}
            alt=""
            fittingType="fit"
            className="h-[36px] w-[36px] object-contain"
          />
          Mes récompenses réservées
        </h2>
        <ClaimList claims={claims} />
      </section>

      <section className="mt-[var(--s7)]">
        <h2 className="flex items-center justify-center gap-[var(--s2)] font-titre text-[1.4rem]">
          <Image
            src={CROWN_ART.transaction}
            alt=""
            fittingType="fit"
            className="h-[28px] w-[28px] object-contain"
          />
          Historique
        </h2>
        <CrownHistory entries={entries} expired={expired || []} />
      </section>

      <div className="mt-[var(--s6)] flex flex-wrap justify-center gap-[var(--s2)]">
        <Link to="/vendeurs" className="btn btn-primary">
          Commander et gagner des cochons
        </Link>
        <Link to="/vendeurs" className="btn btn-outline">
          Voir les partenaires
        </Link>
        <Link to="/" className="btn btn-outline">
          Retour à l'accueil
        </Link>
      </div>

      <p className="justifie mt-[var(--s5)] border border-[var(--filet)] p-[var(--s3)] text-[0.82rem] text-[var(--gris)]">
        Les cochons n'ont aucune valeur monétaire et ne sont jamais convertis en FCFA. Seules trois
        récompenses existent : boisson locale, portion d'akassa, boule de piron. Les points sont
        crédités après une commande réellement payée, corrigés en cas d'annulation, et consommés en
        commençant par les lots qui expirent le plus tôt. Les récompenses sont servies dans la
        limite des quotas réservés par chaque professionnel.
      </p>
    </div>
  );
}
