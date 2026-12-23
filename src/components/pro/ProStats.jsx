import { formatXof } from "@/lib/format";

const Card = ({ label, value, hint }) => (
  <div className="card p-[var(--s3)]">
    <p className="text-[0.8rem] text-[var(--gris)]">{label}</p>
    <p className="mt-[2px] font-titre text-[1.5rem] font-extrabold leading-none">{value}</p>
    {hint ? <p className="mt-[var(--s1)] text-[0.75rem] text-[var(--gris)]">{hint}</p> : null}
  </div>
);

/** Indicateurs du professionnel, calculés sur ses propres commandes et sa carte. */
export function ProStats({ stats }) {
  if (!stats) return null;

  return (
    <section aria-labelledby="stats-pro">
      <h2 id="stats-pro" className="font-titre text-[1.15rem]">
        Mon activité
      </h2>
      <div className="mt-[var(--s2)] grid gap-[var(--s2)] sm:grid-cols-2 lg:grid-cols-3">
        <Card label="Commandes payées" value={stats.paid} />
        <Card label="Chiffre d'affaires réglé" value={formatXof(stats.revenue_xof)} />
        <Card label="À préparer" value={stats.toPrepare} />
        <Card label="Prêtes à remettre" value={stats.ready} />
        <Card
          label="Articles à la carte"
          value={stats.products}
          hint={`${stats.unavailable} indisponible(s)`}
        />
        <Card label="Articles en rupture" value={stats.outOfStock} hint="stock à zéro" />
      </div>
      <p className="aide mt-[var(--s2)]">
        Montants et compteurs calculés sur vos commandes réelles, sans estimation.
      </p>
    </section>
  );
}