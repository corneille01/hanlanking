import { formatXof } from "@/lib/format";

const Metric = ({ label, value, hint }) => (
  <div className="card p-[var(--s3)]">
    <p className="text-[0.8rem] text-[var(--gris)]">{label}</p>
    <p className="font-titre text-[1.15rem] font-bold">{value}</p>
    {hint ? <p className="text-[0.75rem] text-[var(--gris)]">{hint}</p> : null}
  </div>
);

/** Indicateurs chiffrés du client sur la période choisie. */
export function ClientStats({ data }) {
  const { counts, range, allTime } = data;
  return (
    <section className="mt-[var(--s5)]" aria-label="Mes chiffres">
      <div className="grid grid-cols-2 gap-[var(--s2)] sm:grid-cols-3 lg:grid-cols-4">
        <Metric label="Commandes" value={counts.total} hint="sur la période" />
        <Metric label="En attente" value={counts.pending} />
        <Metric label="Terminées" value={counts.done} />
        <Metric label="Annulées" value={counts.cancelled} />
        <Metric label="Dépenses" value={formatXof(range.spent_xof)} hint="sur la période" />
        <Metric
          label="Cumul depuis l'inscription"
          value={formatXof(allTime.spent_xof)}
          hint={`${allTime.orders} commande${allTime.orders > 1 ? "s" : ""}`}
        />
        <Metric label="Commandes payées" value={range.orders} />
        <Metric
          label="Remboursements"
          value={formatXof(range.refunded_xof)}
          hint="sur la période"
        />
      </div>
    </section>
  );
}