import { createFileRoute, Link } from "@tanstack/react-router";
import { getCrownProgram } from "@/lib/server-fns-crowns";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Image } from "@/components/ui/image";
import { CrownBalance } from "@/components/crowns/CrownBalance";
import { CrownOfferCard } from "@/components/crowns/CrownOfferCard";
import { ClaimList } from "@/components/crowns/ClaimList";
import { CrownHistory } from "@/components/crowns/CrownHistory";
import { CROWN_ART } from "@/lib/crown-assets";
import { CROWN_CAP, CROWN_CATEGORIES, CROWN_COSTS, CROWNS_PER_XOF } from "@/lib/crowns";

export const Route = createFileRoute("/_authed/couronnes")({
  loader: () => getCrownProgram(),
  head: () => ({
    meta: [
      { title: "Les Cochons Couronnés — HANLAN BÉNIN" },
      {
        name: "description",
        content:
          "Cumulez des cochons à chaque commande chez les professionnels du hanlan et échangez-les contre une boisson locale, une portion d'akassa ou une boule de piron.",
      },
    ],
  }),
  component: CrownsPage,
});

function CrownsPage() {
  const { balance, cap, expires_at, expired, offers, claims, entries } = Route.useLoaderData();

  return (
    <div className="mx-auto w-full max-w-[900px] px-[var(--s4)] py-[var(--s6)] text-center">
      <Breadcrumbs
        items={[{ label: "Mon compte", to: "/compte" }, { label: "Les Cochons Couronnés" }]}
      />

      <Image
        src={CROWN_ART.mascot}
        alt="Le Cochon Couronné, mascotte du programme de fidélité HANLAN"
        fittingType="fit"
        className="mx-auto mt-[var(--s3)] h-[150px] w-[150px] object-contain"
      />

      <h1 className="equilibre mt-[var(--s2)] font-titre text-[clamp(1.7rem,4vw,2.3rem)]">
        Les Cochons Couronnés
      </h1>
      <p className="justifie mesure mx-auto mt-[var(--s2)] text-[var(--gris)]">
        Le programme de fidélité collectif du hanlan, porté par Le Cochon Couronné. Chaque commande
        réglée chez un professionnel participant alimente un seul portefeuille : {CROWNS_PER_XOF}{" "}
        FCFA de produits payés donnent 1 cochon. Vos cochons s'échangent chez les professionnels
        participants contre trois récompenses seulement : une boisson locale, une portion d'akassa ou
        une boule de piron.
      </p>

      <div className="mt-[var(--s4)]">
        <CrownBalance balance={balance} cap={cap} expiresAt={expires_at} expired={expired} />
      </div>

      <ol className="mt-[var(--s4)] grid gap-[var(--s3)] text-start sm:grid-cols-2">
        <li className="card p-[var(--s3)]">
          <p className="font-bold">1. Commandez où vous voulez</p>
          <p className="justifie text-[0.9rem] text-[var(--gris)]">
            Un cochon par {CROWNS_PER_XOF} FCFA de produits payés, sans minimum d'achat. Les frais de
            livraison et frais annexes ne comptent pas.
          </p>
        </li>
        <li className="card p-[var(--s3)]">
          <p className="font-bold">2. Les fractions comptent</p>
          <p className="justifie text-[0.9rem] text-[var(--gris)]">
            250 FCFA donnent 0,25 cochon, 1 500 FCFA donnent 1,5 cochon. Rien n'est arrondi à la
            baisse.
          </p>
        </li>
        <li className="card p-[var(--s3)]">
          <p className="font-bold">3. Un portefeuille commun</p>
          <p className="justifie text-[0.9rem] text-[var(--gris)]">
            Tous les professionnels alimentent le même solde, plafonné à {CROWN_CAP} cochons.
          </p>
        </li>
        <li className="card p-[var(--s3)]">
          <p className="font-bold">4. Échangez en boutique</p>
          <p className="justifie text-[0.9rem] text-[var(--gris)]">
            Vous réservez une récompense, un code à 6 chiffres est généré, le professionnel le
            valide en vous remettant le produit.
          </p>
        </li>
      </ol>

      <Image
        src={CROWN_ART.rewards}
        alt="Le Cochon Couronné présentant une boisson locale, une portion d'akassa et des boules de piron"
        fittingType="fit"
        className="mx-auto mt-[var(--s6)] h-[190px] w-full max-w-[320px] object-contain"
      />

      {Object.entries(CROWN_CATEGORIES).map(([key, category]) => {
        const list = offers.filter((offer) => offer.category === key);
        return (
          <section key={key} className="mt-[var(--s5)]" aria-labelledby={`crown-${key}`}>
            <h2 id={`crown-${key}`} className="font-titre text-[1.3rem]">
              <i className={`fa-solid ${category.icon} mr-[var(--s2)]`} aria-hidden="true" />
              {category.label}
            </h2>
            <p className="mt-[var(--s1)] text-[0.9rem] text-[var(--gris)]">
              {CROWN_COSTS[key]} cochons la portion
            </p>
            {list.length ? (
              <ul className="mt-[var(--s3)] grid gap-[var(--s3)] sm:grid-cols-2">
                {list.map((offer) => (
                  <CrownOfferCard
                    key={offer.id}
                    offer={offer}
                    balance={balance}
                    expired={expired}
                  />
                ))}
              </ul>
            ) : (
              <p className="mt-[var(--s3)] border border-[var(--filet)] p-[var(--s3)] text-[0.9rem] text-[var(--gris)]">
                Aucun professionnel ne propose encore cette récompense.
              </p>
            )}
          </section>
        );
      })}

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
        <CrownHistory entries={entries} />
      </section>

      <div className="mt-[var(--s6)] flex flex-wrap justify-center gap-[var(--s2)]">
        <Link to="/vendeurs" className="btn btn-primary">
          Commander et gagner des cochons
        </Link>
        <Link to="/" className="btn btn-outline">
          Retour à l'accueil
        </Link>
      </div>

      <p className="justifie mt-[var(--s5)] border border-[var(--filet)] p-[var(--s3)] text-[0.82rem] text-[var(--gris)]">
        Les cochons n'ont aucune valeur monétaire, ne sont ni remboursables ni échangeables contre
        de l'argent. Ils sont crédités uniquement après une commande réellement payée, et corrigés
        en cas d'annulation ou de remboursement. Les récompenses sont servies dans la limite des
        quantités réservées par chaque professionnel. La plateforme fixe les règles et les coûts,
        les professionnels choisissent les produits offerts.
      </p>
    </div>
  );
}