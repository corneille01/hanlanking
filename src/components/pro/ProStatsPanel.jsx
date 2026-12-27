import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatXof } from "@/lib/format";
import { deltaPercent } from "@/lib/period";
import { downloadCsv } from "@/lib/download";
import { exportProOrders } from "@/lib/server-fns-pro-stats";

const Metric = ({ label, value, delta }) => (
  <div className="card p-[var(--s3)]">
    <p className="text-[0.78rem] text-[var(--gris)]">{label}</p>
    <p className="font-titre text-[1.1rem] font-bold">{value}</p>
    {delta === null || delta === undefined ? null : (
      <p
        className={`text-[0.75rem] ${
          delta >= 0 ? "text-[var(--piment)]" : "text-[var(--erreur)]"
        }`}
      >
        <i
          className={`fa-solid ${delta >= 0 ? "fa-arrow-trend-up" : "fa-arrow-trend-down"} mr-[4px]`}
          aria-hidden="true"
        />
        {delta >= 0 ? "+" : ""}
        {delta} % vs période précédente
      </p>
    )}
  </div>
);

const List = ({ title, items, amount }) => (
  <section className="card p-[var(--s4)]">
    <h3 className="font-titre text-[1rem]">{title}</h3>
    {items.length ? (
      <ol className="mt-[var(--s3)] space-y-[var(--s2)]">
        {items.map((item) => (
          <li key={item.name} className="flex items-center justify-between gap-[var(--s2)] text-[0.9rem]">
            <span className="min-w-0 break-words text-start">{item.name}</span>
            <span className="whitespace-nowrap font-bold">
              {amount ? formatXof(item.amount_xof) : item.qty}
            </span>
          </li>
        ))}
      </ol>
    ) : (
      <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--gris)]">
        Aucune vente sur cette période.
      </p>
    )}
  </section>
);

/** Performances du point de vente sélectionné, ou de tous ceux du compte. */
export function ProStatsPanel({ data, period }) {
  const exportOrders = useServerFn(exportProOrders);
  const [busy, setBusy] = useState(false);
  const stats = data.current;

  const runExport = async () => {
    setBusy(true);
    try {
      const result = await exportOrders({
        data: { vendor_id: data.scope || undefined, from: period.from, to: period.to },
      });
      downloadCsv(result.filename, result.csv);
      toast.success(`${result.rows} commande(s) exportée(s).`);
    } catch (caught) {
      toast.error(caught?.message || "L'export n'a pas pu être préparé.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-[var(--s5)]">
      <div className="flex flex-wrap items-center justify-between gap-[var(--s2)]">
        <div className="text-start">
          <p className="font-bold">{data.scopeName}</p>
          <p className="text-[0.85rem] text-[var(--gris)]">
            {period.display} - heures du Bénin (UTC+1)
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline text-[0.9rem]"
          onClick={runExport}
          disabled={busy}
        >
          <i className="fa-solid fa-file-csv" aria-hidden="true" />
          {busy ? "Préparation…" : "Exporter les commandes (CSV)"}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-[var(--s2)] sm:grid-cols-3 lg:grid-cols-4">
        <Metric label="Commandes reçues" value={stats.orders} delta={deltaPercent(stats.orders, data.previous.orders)} />
        <Metric label="En attente" value={stats.pending} />
        <Metric label="Acceptées" value={stats.accepted} />
        <Metric label="En préparation" value={stats.preparing} />
        <Metric label="Terminées" value={stats.done} />
        <Metric label="Annulées" value={stats.cancelled} />
        <Metric label="Ventes payées" value={stats.sales} delta={deltaPercent(stats.sales, data.previous.sales)} />
        <Metric
          label="Chiffre d'affaires"
          value={formatXof(stats.revenue_xof)}
          delta={deltaPercent(stats.revenue_xof, data.previous.revenue_xof)}
        />
        <Metric label="Panier moyen" value={formatXof(stats.average_xof)} />
        <Metric label="Clients" value={data.customers.total} />
        <Metric label="Nouveaux clients" value={data.customers.new} />
        <Metric label="Clients récurrents" value={data.customers.returning} />
        <Metric label="Avis reçus" value={data.reviews.count} />
        <Metric label="Note moyenne" value={`${data.reviews.average} / 5`} />
        <Metric label="Cumul commandes" value={data.allTime.orders} />
        <Metric label="Cumul chiffre d'affaires" value={formatXof(data.allTime.revenue_xof)} />
      </div>

      <div className="grid gap-[var(--s4)] lg:grid-cols-2">
        <section className="card p-[var(--s4)]">
          <h3 className="font-titre text-[1rem]">Évolution du chiffre d'affaires</h3>
          {data.monthly.length ? (
            <div className="mt-[var(--s3)] h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.monthly} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke="var(--filet)" strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--gris)" }} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--gris)" }} width={54} />
                  <Tooltip
                    formatter={(value) => [formatXof(value), "Chiffre d'affaires"]}
                    contentStyle={{ borderRadius: "var(--radius)", fontSize: 12 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenue_xof"
                    stroke="var(--kpete)"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--gris)]">
              Aucune vente payée sur cette période.
            </p>
          )}
        </section>

        <section className="card p-[var(--s4)]">
          <h3 className="font-titre text-[1rem]">Comparaison des établissements</h3>
          {data.byVendor.length > 1 ? (
            <div className="mt-[var(--s3)] h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.byVendor}
                  layout="vertical"
                  margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
                >
                  <CartesianGrid stroke="var(--filet)" strokeDasharray="3 3" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "var(--gris)" }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={96}
                    tick={{ fontSize: 11, fill: "var(--gris)" }}
                  />
                  <Tooltip
                    formatter={(value) => [formatXof(value), "Chiffre d'affaires"]}
                    contentStyle={{ borderRadius: "var(--radius)", fontSize: 12 }}
                  />
                  <Bar dataKey="revenue_xof" fill="var(--braise)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--gris)]">
              Enregistrez un second point de vente pour comparer vos établissements.
            </p>
          )}
        </section>

        <List title="Produits les plus vendus" items={data.topProducts} amount />
        <List title="Accompagnements les plus demandés" items={data.topSides} />

        <section className="card p-[var(--s4)]">
          <h3 className="font-titre text-[1rem]">Évolution des notes</h3>
          {data.reviews.monthly.length ? (
            <div className="mt-[var(--s3)] h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.reviews.monthly} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke="var(--filet)" strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--gris)" }} />
                  <YAxis domain={[0, 5]} tick={{ fontSize: 11, fill: "var(--gris)" }} width={30} />
                  <Tooltip contentStyle={{ borderRadius: "var(--radius)", fontSize: 12 }} />
                  <Line type="monotone" dataKey="average" stroke="var(--lagune)" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--gris)]">
              Aucun avis publié pour le moment.
            </p>
          )}
        </section>

        <section className="card p-[var(--s4)]">
          <h3 className="font-titre text-[1rem]">Roi cochon</h3>
          <p className="mt-[var(--s2)] text-[0.9rem]">
            {data.crowns.offered} récompense(s) proposée(s), {data.crowns.quota} unité(s)
            réservée(s), {data.crowns.used} remise(s) effectuée(s).
          </p>
          <p className="aide mt-[var(--s2)]">
            Les cochons sont comptés sur l'ensemble du programme ; le détail par établissement se
            règle dans l'onglet Roi cochon.
          </p>
        </section>
      </div>
    </div>
  );
}