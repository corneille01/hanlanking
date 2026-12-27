import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DELIVERY_STATUS } from "@/lib/delivery";
import { ORDER_STATUS } from "@/lib/order-status";

const AXIS = { fontSize: 11, fill: "var(--gris)" };
const PALETTE = [
  "var(--kpete)",
  "var(--braise)",
  "var(--lagune)",
  "var(--piment)",
  "var(--trait)",
  "var(--erreur)",
];

/** Deux statuts peuvent porter le même libellé : on les additionne. */
function mergeByLabel(rows, dictionary) {
  const totals = new Map();
  for (const row of rows || []) {
    if (!row || !row.count) continue;
    const label = dictionary[row.status]?.label || row.status;
    totals.set(label, (totals.get(label) || 0) + row.count);
  }
  return [...totals]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

function ChartCard({ title, className = "", children }) {
  return (
    <section className={`card p-[var(--s4)] ${className}`}>
      <h2 className="font-titre text-[1.05rem]">{title}</h2>
      {children}
    </section>
  );
}

/** Graphiques d'administration, dessinés sur les mêmes chiffres que les indicateurs. */
export function AdminCharts({ stats }) {
  if (!stats) return null;

  const orders = mergeByLabel(stats.orders?.statuses, ORDER_STATUS);
  const deliveries = mergeByLabel(stats.deliveries, DELIVERY_STATUS);
  const communes = (stats.communes || []).filter((row) => row.count > 0).slice(0, 8);

  return (
    <div className="grid gap-[var(--s3)] lg:grid-cols-2">
      <ChartCard title="Commandes par statut" className="lg:col-span-2">
        {orders.length ? (
          <div
            className="mt-[var(--s2)] w-full"
            style={{ height: Math.max(170, orders.length * 34) }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={orders}
                layout="vertical"
                margin={{ top: 4, right: 16, bottom: 4, left: 4 }}
              >
                <CartesianGrid strokeDasharray="2 4" stroke="var(--filet)" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={AXIS} />
                <YAxis type="category" dataKey="label" width={118} tick={AXIS} />
                <Tooltip cursor={{ fill: "var(--cendre-2)" }} />
                <Bar dataKey="count" name="Commandes" fill="var(--kpete)" barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="aide mt-[var(--s2)]">Aucune commande enregistrée.</p>
        )}
      </ChartCard>

      <ChartCard title="Livraisons par état">
        {deliveries.length ? (
          <>
            <div className="mt-[var(--s2)] h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={deliveries}
                    dataKey="count"
                    nameKey="label"
                    innerRadius="55%"
                    outerRadius="82%"
                    stroke="var(--surface)"
                  >
                    {deliveries.map((row, index) => (
                      <Cell key={row.label} fill={PALETTE[index % PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="mt-[var(--s2)] space-y-[var(--s1)] text-[0.85rem]">
              {deliveries.map((row, index) => (
                <li key={row.label} className="flex items-center justify-between gap-[var(--s2)]">
                  <span className="flex min-w-0 items-center gap-[var(--s2)]">
                    <span
                      className="inline-block h-[10px] w-[10px] shrink-0"
                      style={{ background: PALETTE[index % PALETTE.length] }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 break-words text-[var(--gris)]">{row.label}</span>
                  </span>
                  <span className="font-bold">{row.count}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="aide mt-[var(--s2)]">Aucune livraison enregistrée.</p>
        )}
      </ChartCard>

      <ChartCard title="Profils publiés par commune">
        {communes.length ? (
          <div
            className="mt-[var(--s2)] w-full"
            style={{ height: Math.max(170, communes.length * 32) }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={communes.map((row) => ({ label: row.name, count: row.count }))}
                layout="vertical"
                margin={{ top: 4, right: 16, bottom: 4, left: 4 }}
              >
                <CartesianGrid strokeDasharray="2 4" stroke="var(--filet)" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={AXIS} />
                <YAxis type="category" dataKey="label" width={104} tick={AXIS} />
                <Tooltip cursor={{ fill: "var(--cendre-2)" }} />
                <Bar dataKey="count" name="Profils" fill="var(--lagune)" barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="aide mt-[var(--s2)]">Aucun profil publié pour le moment.</p>
        )}
      </ChartCard>
    </div>
  );
}

export default AdminCharts;