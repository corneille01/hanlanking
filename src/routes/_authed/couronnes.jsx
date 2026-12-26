import { createFileRoute, Link } from "@tanstack/react-router";
import { getCrownProgram } from "@/lib/server-fns-crowns";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CrownBalance } from "@/components/crowns/CrownBalance";
import { CrownOfferCard } from "@/components/crowns/CrownOfferCard";
import { ClaimList } from "@/components/crowns/ClaimList";
import { CrownHistory } from "@/components/crowns/CrownHistory";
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
      <Breadcrumbs items={[{ label: "Mon compte", to: "/compte" }, { label: "Les Cochons Couronnés" }]} />

      <h1 className="equilibre mt-[var(--s3)] font-titre text-[clamp(1.7rem,4vw,2.3rem)]">
        <i className="fa-solid fa-crown mr-[var(--s2)] text-[var(--gari)]" aria-hidden="true" />
        Les Cochons Couronnés
      </h1>
      <p className="justifie mesure mx-auto mt-[var(--s2)] text-[var(--gris)]">
        Le programme de fidélité collectif du hanlan. Chaque commande réglée chez un professionnel
        vous rapporte un cochon par {CROWNS_PER_XOF} FCFA. Vos cochons s'échangent librement, chez
        les professionnels participants, contre trois récompenses seulement : une boisson locale,
        une portion d'akassa ou une boule de piron.
      </p>

      <div className="mt-[var(--s4)]">
        <CrownBalance balance={balance} cap={cap} expiresAt={expires_at} expired={expired} />
      </div>

      <ol className="mt-[var(--s4)] grid gap-[var(--s3)] text-start sm:grid-cols-3">
        <li className="card p-[var(--s3)]">
          <p className="font-bold">1. Commandez</p>
          <p className="justifie text-[0.9rem] text-[var(--gris)]">
            Un cochon par {CROWNS_PER_XOF} FCFA réglés, crédité à la remise de la commande.
          </p>
        </li>
        <li className="card p-[var(--s3)]">
          <p className="font-bold">2. Cumulez</p>
          <p className="justifie text-[0.9rem] text-[var(--gris)]">
            Plafond de {CROWN_CAP} cochons, valables six mois et prolongés à chaque commande.
          </p>
        </li>
        <li className="card p-[var(--s3)]">
          <p className="font-bold">3. Échangez</p>
          <p className="justifie text-[0.9rem] text-[var(--gris)]">
            Choisissez un produit offert, recevez un code à présenter en boutique.
          </p>
        </li>
      </ol>

      {Object.entries(CROWN_CATEGORIES).map(([key, category]) => {
        const list = offers.filter((offer) => offer.category === key);
        return (
          <section key={key} className="mt-[var(--s6)]" aria-labelledby={`crown-${key}`}>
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

      <h2 className="mt-[var(--s7)] font-titre text-[1.4rem]">Mes récompenses réservées</h2>
      <ClaimList claims={claims} />

      <h2 className="mt-[var(--s7)] font-titre text-[1.4rem]">Historique</h2>
      <CrownHistory entries={entries} />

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
        de l'argent. Les récompenses sont servies dans la limite des quantités réservées par chaque
        professionnel. La plateforme fixe les règles et les coûts, les professionnels choisissent
        les produits offerts.
      </p>
    </div>
  );
}