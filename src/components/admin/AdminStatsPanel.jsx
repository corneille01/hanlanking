import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatXof } from "@/lib/format";
import { downloadCsv } from "@/lib/download";
import { exportAdminData } from "@/lib/server-fns-admin-stats";

const GRANULARITIES = [
  { key: "day", label: "Jour" },
  { key: "week", label: "Semaine" },
  { key: "month", label: "Mois" },
  { key: "year", label: "Année" },
];

const CATEGORIES = [
  { key: "commandes", label: "Commandes" },
  { key: "professionnels", label: "Professionnels" },
  { key: "clients", label: "Clients" },
  { key: "avis", label: "Avis" },
  { key: "couronnes", label: "Roi cochon" },
];

const Card = ({ label, value, hint }) => (
  <div className="card p-[var(--s3)]">
    <p className="text-[0.78rem] text-[var(--gris)]">{label}</p>
    <p className="font-titre text-[1.1rem] font-bold">{value}</p>
    {hint ? <p className="text-[0.72rem] text-[var(--gris)]">{hint}</p> : null}
  </div>
);

const Block = ({ title, children, note }) => (
  <section className="card p-[var(--s4)]">
    <h3 className="font-titre text-[1rem]">{title}</h3>
    {note ? <p className="aide mt-[var(--s1)]">{note}</p> : null}
    <div className="mt-[var(--s3)] grid grid-cols-2 gap-[var(--s2)] sm:grid-cols-3 lg:grid-cols-4">
      {children}
    </div>
  </section>
);

/** Vision globale de la plateforme, montants strictement séparés. */
export function AdminStatsPanel({ data, period }) {
  const navigate = useNavigate();
  const exportData = useServerFn(exportAdminData);
  const [selected, setSelected] = useState(["commandes"]);
  const [busy, setBusy] = useState(false);

  const toggle = (key) =>
    setSelected((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );

  const runExport = async () => {
    setBusy(true);
    try {
      const result = await exportData({
        data: {
          from: period.from || undefined,
          to: period.to || undefined,
          categories: selected,
        },
      });
      for (const file of result.files) downloadCsv(file.filename, file.csv);
      toast.success(`${result.files.length} fichier(s) exporté(s). L'opération est tracée.`);
    } catch (caught) {
      toast.error(caught?.message || "L'export n'a pas pu être préparé.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-[var(--s4)]">
      <p className="text-center text-[0.85rem] text-[var(--gris)]">
        {period.display} - heures du Bénin (UTC+1)
      </p>

      <Block
        title="Argent"
        note="Le montant des commandes n'est pas de l'argent encaissé : seuls les paiements confirmés le sont."
      >
        <Card label="Montant des commandes" value={formatXof(data.money.orders_xof)} hint="hors annulées" />
        <Card label="Réellement encaissé" value={formatXof(data.money.paid_xof)} hint="remboursements déduits" />
        <Card label="Remboursements" value={formatXof(data.money.refunds_xof)} />
        <Card label="Paiements en attente" value={formatXof(data.money.pending_xof)} />
        <Card label="Paiements échoués" value={data.money.failed} />
        <Card label="Reversé aux professionnels" value={formatXof(data.money.payouts_xof)} />
        <Card label="À reverser" value={formatXof(data.money.payouts_pending_xof)} />
        <Card label="Commissions plateforme" value={formatXof(data.money.commission_xof)} />
        <Card label="Cumul commandes" value={formatXof(data.money.all_orders_xof)} hint="depuis le début" />
        <Card label="Cumul encaissé" value={formatXof(data.money.all_paid_xof)} hint="depuis le début" />
      </Block>

      <Block title="Commandes">
        <Card label="Total" value={data.orders.total} />
        <Card label="En cours" value={data.orders.active} />
        <Card label="Terminées" value={data.orders.done} />
        <Card label="Annulées" value={data.orders.cancelled} />
        <Card label="Transactions Stripe" value={data.payments.stripe} />
        <Card label="Transactions Kkiapay" value={data.payments.kkiapay} />
      </Block>

      <Block title="Acteurs">
        <Card label="Clients" value={data.people.clients} />
        <Card label="Nouveaux clients" value={data.people.new_clients} hint="sur la période" />
        <Card label="Professionnels" value={data.people.vendors} />
        <Card label="Professionnels actifs" value={data.people.active_vendors} hint="au moins une vente payée" />
        <Card label="Nouveaux points de vente" value={data.people.new_vendors} />
        <Card label="PDV publiés" value={data.people.published_vendors} />
        <Card label="PDV ouverts" value={data.people.open_vendors} />
        <Card label="PDV fermés" value={data.people.closed_vendors} />
        <Card label="Avis publiés" value={data.reviews.count} />
        <Card label="Note moyenne" value={`${data.reviews.average} / 5`} />
        <Card label="Cochons gagnés" value={data.crowns.earned} />
        <Card label="Cochons utilisés" value={data.crowns.used} />
      </Block>

      <section className="card p-[var(--s4)]">
        <div className="flex flex-wrap items-center justify-between gap-[var(--s2)]">
          <h3 className="font-titre text-[1rem]">Évolution de l'activité</h3>
          <div className="flex flex-wrap gap-[var(--s1)]" role="group" aria-label="Granularité">
            {GRANULARITIES.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() =>
                  navigate({
                    to: "/admin/statistiques",
                    replace: true,
                    resetScroll: false,
                    search: (previous) => ({ ...previous, granularite: item.key }),
                  })
                }
                className={
                  data.granularity === item.key
                    ? "btn btn-primary px-[var(--s3)] text-[0.8rem]"
                    : "btn btn-outline px-[var(--s3)] text-[0.8rem]"
                }
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        {data.series.length ? (
          <div className="mt-[var(--s3)] h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="var(--filet)" strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--gris)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--gris)" }} width={54} />
                <Tooltip
                  formatter={(value, name) =>
                    name === "revenue_xof" ? [formatXof(value), "Commandes"] : [value, "Commandes"]
                  }
                  contentStyle={{ borderRadius: "var(--radius)", fontSize: 12 }}
                />
                <Bar dataKey="revenue_xof" fill="var(--kpete)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="mt-[var(--s3)] text-[0.9rem] text-[var(--gris)]">
            Aucune commande sur cette période.
          </p>
        )}
      </section>

      <section className="card p-[var(--s4)]">
        <h3 className="font-titre text-[1rem]">Export global</h3>
        <p className="aide mt-[var(--s1)]">
          Les fichiers respectent la période affichée. Chaque export est inscrit au journal
          d'audit.
        </p>
        <div className="mt-[var(--s3)] flex flex-wrap justify-center gap-[var(--s2)]">
          {CATEGORIES.map((item) => (
            <label
              key={item.key}
              className={`btn text-[0.85rem] ${
                selected.includes(item.key) ? "btn-primary" : "btn-outline"
              }`}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={selected.includes(item.key)}
                onChange={() => toggle(item.key)}
              />
              <i
                className={`fa-solid ${
                  selected.includes(item.key) ? "fa-square-check" : "fa-square"
                } mr-[var(--s2)]`}
                aria-hidden="true"
              />
              {item.label}
            </label>
          ))}
        </div>
        <button
          type="button"
          className="btn btn-gari mt-[var(--s3)] w-full"
          onClick={runExport}
          disabled={busy || !selected.length}
        >
          <i className="fa-solid fa-file-csv" aria-hidden="true" />
          {busy ? "Préparation…" : "Exporter la sélection (CSV)"}
        </button>
      </section>
    </div>
  );
}