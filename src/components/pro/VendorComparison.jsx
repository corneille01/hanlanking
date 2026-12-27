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

/** Quantile par interpolation linéaire : robuste même avec peu d'établissements. */
const quantile = (sorted, ratio) => {
  if (!sorted.length) return 0;
  const position = (sorted.length - 1) * ratio;
  const base = Math.floor(position);
  const rest = position - base;
  const next = sorted[base + 1];
  return next === undefined ? sorted[base] : sorted[base] + rest * (next - sorted[base]);
};

const listNames = (rows) =>
  rows.length === 1
    ? rows[0].name
    : `${rows.slice(0, -1).map((row) => row.name).join(", ")} et ${rows[rows.length - 1].name}`;

/**
 * Comparaison des établissements expliquée en clair : les quartiles servent à
 * désigner le haut, le milieu et le bas de l'activité, jamais à afficher des
 * « Q1 » au professionnel.
 */
export function VendorComparison({ vendors }) {
  const rows = [...vendors].sort((a, b) => b.revenue_xof - a.revenue_xof);
  const total = rows.reduce((sum, row) => sum + Number(row.revenue_xof || 0), 0);
  const revenues = rows.map((row) => Number(row.revenue_xof || 0)).sort((a, b) => a - b);
  const median = quantile(revenues, 0.5);
  const high = quantile(revenues, 0.75);
  const low = quantile(revenues, 0.25);

  const share = (list) => {
    if (!total) return 0;
    const sum = list.reduce((acc, row) => acc + Number(row.revenue_xof || 0), 0);
    return Math.round((sum / total) * 100);
  };

  const top = rows.filter((row) => row.revenue_xof >= high);
  const bottom = rows.filter((row) => row.revenue_xof <= low);
  const best = rows[0];
  const worst = rows[rows.length - 1];

  return (
    <section className="card p-[var(--s4)]">
      <h3 className="font-titre text-[1rem]">Comparaison de mes établissements</h3>

      {rows.length > 1 ? (
        <div className="mt-[var(--s3)] h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows}
              layout="vertical"
              margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
            >
              <CartesianGrid stroke="var(--filet)" strokeDasharray="3 3" />
              <XAxis type="number" tick={{ fontSize: 11, fill: "var(--gris)" }} />
              <YAxis
                type="category"
                dataKey="name"
                width={92}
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
      ) : null}

      {rows.length === 0 || total === 0 ? (
        <p className="mt-[var(--s3)] text-[0.9rem] text-[var(--gris)]">
          Aucune vente encaissée sur cette période : la comparaison apparaîtra dès la première
          commande payée.
        </p>
      ) : rows.length === 1 ? (
        <p className="mt-[var(--s3)] text-[0.9rem]">
          <strong>{best.name}</strong> a encaissé {formatXof(total)} sur la période. Enregistrez un
          second point de vente pour comparer vos établissements.
        </p>
      ) : (
        <ul className="mt-[var(--s3)] space-y-[var(--s2)] text-[0.9rem]">
          {top.length && top.length < rows.length ? (
            <li>
              <i className="fa-solid fa-arrow-trend-up mr-[var(--s2)] text-[var(--piment)]" aria-hidden="true" />
              <strong>{listNames(top)}</strong>
              {top.length > 1 ? " concentrent " : " concentre "}
              {share(top)} % de votre chiffre d'affaires. C'est votre moteur : gardez-y la
              disponibilité et la carte à jour.
            </li>
          ) : null}

          {bottom.length && bottom.length < rows.length ? (
            <li>
              <i className="fa-solid fa-arrow-trend-down mr-[var(--s2)] text-[var(--erreur)]" aria-hidden="true" />
              À l'inverse, <strong>{listNames(bottom)}</strong>
              {bottom.length > 1 ? " ne pèsent que " : " ne pèse que "}
              {share(bottom)} %. Un ajustement des horaires, de la carte ou de la visibilité peut
              rapprocher cet établissement du niveau médian.
            </li>
          ) : null}

          <li>
            <i className="fa-solid fa-scale-balanced mr-[var(--s2)] text-[var(--gris)]" aria-hidden="true" />
            L'écart entre <strong>{best.name}</strong> ({formatXof(best.revenue_xof)}) et{" "}
            <strong>{worst.name}</strong> ({formatXof(worst.revenue_xof)}) est de{" "}
            <strong>{formatXof(best.revenue_xof - worst.revenue_xof)}</strong>.
          </li>

          <li>
            <i className="fa-solid fa-bullseye mr-[var(--s2)] text-[var(--lagune)]" aria-hidden="true" />
            Un établissement au-dessus de <strong>{formatXof(high)}</strong> sur la période se situe
            dans le haut de votre activité ; la moitié de vos établissements encaisse plus de{" "}
            <strong>{formatXof(median)}</strong>.
          </li>
        </ul>
      )}
    </section>
  );
}