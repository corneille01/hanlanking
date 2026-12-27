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

const Empty = ({ text }) => (
  <p className="mt-[var(--s3)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
    {text}
  </p>
);

/** Évolution des dépenses et répartition par professionnel. */
export function ClientCharts({ data }) {
  return (
    <div className="mt-[var(--s5)] grid gap-[var(--s4)] lg:grid-cols-2">
      <section className="card p-[var(--s4)]">
        <h2 className="font-titre text-[1.1rem]">Évolution de mes dépenses</h2>
        {data.monthly.length ? (
          <div className="mt-[var(--s3)] h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.monthly} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="var(--filet)" strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--gris)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--gris)" }} width={54} />
                <Tooltip
                  formatter={(value) => [formatXof(value), "Dépenses"]}
                  contentStyle={{ borderRadius: "var(--radius)", fontSize: 12 }}
                />
                <Line
                  type="monotone"
                  dataKey="spent_xof"
                  stroke="var(--kpete)"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <Empty text="Aucune dépense sur cette période." />
        )}
      </section>

      <section className="card p-[var(--s4)]">
        <h2 className="font-titre text-[1.1rem]">Répartition par professionnel</h2>
        {data.byVendor.length ? (
          <div className="mt-[var(--s3)] h-[240px] w-full">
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
                  formatter={(value) => [formatXof(value), "Dépenses"]}
                  contentStyle={{ borderRadius: "var(--radius)", fontSize: 12 }}
                />
                <Bar dataKey="spent_xof" fill="var(--braise)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <Empty text="Aucun professionnel sur cette période." />
        )}
      </section>
    </div>
  );
}