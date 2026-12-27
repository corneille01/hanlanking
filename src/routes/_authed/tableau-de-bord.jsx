import { createFileRoute } from "@tanstack/react-router";
import { getCustomerDashboard } from "@/lib/server-fns-customer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PeriodFilter } from "@/components/dashboard/PeriodFilter";
import { ClientStats } from "@/components/dashboard/ClientStats";
import { ClientCharts } from "@/components/dashboard/ClientCharts";
import { ClientCrowns } from "@/components/dashboard/ClientCrowns";
import { ClientOrders } from "@/components/dashboard/ClientOrders";

const DAYS = { "30d": 30, "90d": 90, "12m": 365 };
const PERIODS = ["30d", "90d", "12m", "all"];

export const Route = createFileRoute("/_authed/tableau-de-bord")({
  validateSearch: (search) => ({
    periode: typeof search.periode === "string" && PERIODS.includes(search.periode)
      ? search.periode
      : "30d",
  }),
  loaderDeps: ({ search }) => ({ periode: search.periode }),
  loader: ({ deps }) => {
    const days = DAYS[deps.periode];
    if (!days) return getCustomerDashboard({ data: {} });
    const to = new Date();
    const from = new Date(to.getTime() - days * 24 * 60 * 60 * 1000);
    return getCustomerDashboard({
      data: { from: from.toISOString(), to: to.toISOString() },
    });
  },
  head: () => ({ meta: [{ title: "Mon tableau de bord — HANLAN BÉNIN" }] }),
  component: DashboardPage,
});

function DashboardPage() {
  const data = Route.useLoaderData();
  const { periode } = Route.useSearch();

  return (
    <div className="mx-auto w-full max-w-[1000px] px-[var(--s4)] py-[var(--s6)]">
      <Breadcrumbs items={[{ label: "Mon compte", to: "/compte" }, { label: "Tableau de bord" }]} />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.7rem,4vw,2.3rem)]">
        Mon tableau de bord
      </h1>
      <p className="mx-auto mt-[var(--s2)] max-w-[640px] text-[0.95rem] text-[var(--gris)]">
        Vos commandes, vos dépenses et vos cochons, calculés à partir des données enregistrées sur
        votre compte.
      </p>
      <PeriodFilter periode={periode} />
      <ClientStats data={data} />
      <ClientCharts data={data} />
      <ClientCrowns crowns={data.crowns} />
      <ClientOrders orders={data.orders} />
    </div>
  );
}