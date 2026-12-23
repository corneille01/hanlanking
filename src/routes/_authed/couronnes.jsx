import { createFileRoute, Link } from "@tanstack/react-router";
import { getCrowns } from "@/lib/server-fns";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EmptyState } from "@/components/EmptyState";
import { CrownBalance } from "@/components/crowns/CrownBalance";
import { RewardCard } from "@/components/crowns/RewardCard";
import { CrownHistory } from "@/components/crowns/CrownHistory";

export const Route = createFileRoute("/_authed/couronnes")({
  loader: () => getCrowns(),
  head: () => ({ meta: [{ title: "Mes Couronnes — HANLAN BÉNIN" }] }),
  component: CrownsPage,
});

function CrownsPage() {
  const { balance, entries, rewards } = Route.useLoaderData();

  return (
    <div className="mx-auto w-full max-w-[900px] px-[var(--s4)] py-[var(--s6)]">
      <Breadcrumbs items={[{ label: "Mon compte", to: "/compte" }, { label: "Mes Couronnes" }]} />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.7rem,4vw,2.3rem)]">Mes Couronnes</h1>
      <p className="mt-[var(--s2)] text-[var(--gris)]">
        Chaque commande réglée vous rapporte des Couronnes, échangeables contre des récompenses.
      </p>

      <div className="mt-[var(--s4)]">
        <CrownBalance balance={balance} />
      </div>

      <h2 className="mt-[var(--s7)] font-titre text-[1.4rem]">Récompenses</h2>
      {rewards.length ? (
        <ul className="mt-[var(--s4)] grid gap-[var(--s3)] sm:grid-cols-2">
          {rewards.map((reward) => (
            <RewardCard key={reward.id} reward={reward} balance={balance} />
          ))}
        </ul>
      ) : (
        <div className="mt-[var(--s4)]">
          <EmptyState
            title="Aucune récompense publiée"
            text="Les récompenses apparaîtront ici dès qu'elles seront ouvertes."
          />
        </div>
      )}

      <h2 className="mt-[var(--s7)] font-titre text-[1.4rem]">Historique</h2>
      <CrownHistory entries={entries} />

      <Link to="/vendeurs" className="btn btn-primary mt-[var(--s6)]">
        Commander et gagner des Couronnes
      </Link>
    </div>
  );
}