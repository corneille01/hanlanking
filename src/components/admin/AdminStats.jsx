import { formatXof } from "@/lib/format";
import { DELIVERY_STATUS } from "@/lib/delivery";
import { REPORT_STATUS } from "@/lib/order-status";
import { AdminCharts } from "@/components/admin/AdminCharts";

const Card = ({ label, value, hint }) => (
  <div className="card p-[var(--s3)]">
    <p className="text-[0.8rem] text-[var(--gris)]">{label}</p>
    <p className="mt-[2px] font-titre text-[1.5rem] font-extrabold leading-none">{value}</p>
    {hint ? <p className="mt-[var(--s1)] text-[0.75rem] text-[var(--gris)]">{hint}</p> : null}
  </div>
);

/** Indicateurs d'administration, tous calculés sur les données réellement en base. */
export function AdminStats({ stats }) {
  if (!stats) return null;

  return (
    <div className="space-y-[var(--s4)]">
      <section aria-labelledby="stats-comptes">
        <h2 id="stats-comptes" className="font-titre text-[1.15rem]">
          Comptes et profils
        </h2>
        <div className="mt-[var(--s2)] grid gap-[var(--s2)] sm:grid-cols-2 lg:grid-cols-4">
          <Card label="Utilisateurs" value={stats.users.total} hint={`${stats.users.admins} administrateur(s)`} />
          <Card label="Profils publiés" value={stats.vendors.publie} hint={`${stats.vendors.verified} vérifié(s)`} />
          <Card label="Profils à examiner" value={stats.vendors.en_attente} />
          <Card label="Profils suspendus" value={stats.vendors.suspendu} />
        </div>
      </section>

      <section aria-labelledby="stats-commandes">
        <h2 id="stats-commandes" className="font-titre text-[1.15rem]">
          Commandes, revenus et remboursements
        </h2>
        <div className="mt-[var(--s2)] grid gap-[var(--s2)] sm:grid-cols-2 lg:grid-cols-4">
          <Card label="Commandes enregistrées" value={stats.orders.total} />
          <Card label="Commandes payées" value={stats.orders.paid} />
          <Card label="Chiffre d'affaires réglé" value={formatXof(stats.orders.revenue_xof)} />
          <Card label="Commission livraison" value={formatXof(stats.orders.commission_xof)} />
          <Card label="Commandes annulées" value={stats.orders.cancelled} />
          <Card label="Commandes remboursées" value={stats.orders.refunded} />
          <Card label="Produits au catalogue" value={stats.products.total} />
          <Card
            label="Stocks"
            value={stats.products.outOfStock}
            hint={`${stats.products.unavailable} article(s) indisponible(s)`}
          />
        </div>
      </section>

      <section aria-labelledby="stats-couronnes">
        <h2 id="stats-couronnes" className="font-titre text-[1.15rem]">
          Fidélité, notifications et signalements
        </h2>
        <div className="mt-[var(--s2)] grid gap-[var(--s2)] sm:grid-cols-2 lg:grid-cols-4">
          <Card label="Cochons attribués" value={stats.crowns.issued} />
          <Card label="Cochons utilisés" value={stats.crowns.used} />
          <Card label="Notifications non lues" value={stats.notifications.unread} />
          <Card
            label="Signalements ouverts"
            value={stats.reports
              .filter((row) => row.status !== "traite")
              .reduce((sum, row) => sum + row.count, 0)}
          />
        </div>
      </section>

      <AdminCharts stats={stats} />

      <div className="grid gap-[var(--s3)] lg:grid-cols-2">
        <section className="card p-[var(--s4)]">
          <h2 className="font-titre text-[1.05rem]">Livraisons</h2>
          {stats.deliveries.length ? (
            <ul className="mt-[var(--s2)] space-y-[var(--s1)] text-[0.9rem]">
              {stats.deliveries.map((row) => (
                <li key={row.status} className="flex justify-between gap-[var(--s2)]">
                  <span className="text-[var(--gris)]">
                    {DELIVERY_STATUS[row.status]?.label || row.status}
                  </span>
                  <span className="font-bold">{row.count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="aide mt-[var(--s2)]">Aucune livraison enregistrée.</p>
          )}
        </section>

        <section className="card p-[var(--s4)]">
          <h2 className="font-titre text-[1.05rem]">Signalements par état</h2>
          {stats.reports.length ? (
            <ul className="mt-[var(--s2)] space-y-[var(--s1)] text-[0.9rem]">
              {stats.reports.map((row) => (
                <li key={row.status} className="flex justify-between gap-[var(--s2)]">
                  <span className="text-[var(--gris)]">
                    {REPORT_STATUS[row.status]?.label || row.status}
                  </span>
                  <span className="font-bold">{row.count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="aide mt-[var(--s2)]">Aucun signalement.</p>
          )}
        </section>

        <section className="card p-[var(--s4)] lg:col-span-2">
          <h2 className="font-titre text-[1.05rem]">Répartition géographique des profils publiés</h2>
          {stats.communes.length ? (
            <ul className="mt-[var(--s2)] grid gap-[var(--s1)] text-[0.9rem] sm:grid-cols-2">
              {stats.communes.map((row) => (
                <li key={row.name} className="flex justify-between gap-[var(--s2)]">
                  <span className="min-w-0 break-words text-[var(--gris)]">{row.name}</span>
                  <span className="font-bold">{row.count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="aide mt-[var(--s2)]">Aucun profil publié pour le moment.</p>
          )}
        </section>
      </div>

      <p className="aide">
        Indicateurs calculés à l'instant sur les données de la base. Aucune valeur n'est simulée.
      </p>
    </div>
  );
}