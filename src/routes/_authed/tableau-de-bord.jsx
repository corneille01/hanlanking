import { createFileRoute } from "@tanstack/react-router";
import { getCustomerDashboard } from "@/lib/server-fns-customer";
import { periodLabel, readPeriodSearch, resolvePeriod } from "@/lib/period";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PeriodFilter } from "@/components/dashboard/PeriodFilter";
import { ClientStats } from "@/components/dashboard/ClientStats";
import { ClientCharts } from "@/components/dashboard/ClientCharts";
import { ClientCrowns } from "@/components/dashboard/ClientCrowns";
import { ClientOrders } from "@/components/dashboard/ClientOrders";

export const Route = createFileRoute("/_authed/tableau-de-bord")({
  validateSearch: (search) => readPeriodSearch(search),
  loaderDeps: ({ search }) => ({ periode: search.periode, du: search.du, au: search.au }),
  loader: ({ deps }) => {
    const period = resolvePeriod(deps);
    return getCustomerDashboard({
      data: { from: period.from || undefined, to: period.to || undefined },
    }).then((data) => ({ data, period }));
  },
  head: () => ({ meta: [{ title: "Mon tableau de bord — HANLAN BÉNIN" }] }),
  component: DashboardPage,
});

function DashboardPage() {
  const { data, period } = Route.useLoaderData();
  const { du, au } = Route.useSearch();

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
      <PeriodFilter
        du={du}
        au={au}
        from={period.from}
        to={period.to}
        path="/tableau-de-bord"
      />
      <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--gris)]">
        {periodLabel(period)} - heures du Bénin (UTC+1)
      </p>
      <ClientStats data={data} />
      <ClientCharts data={data} />
      <ClientCrowns crowns={data.crowns} />
      <ClientOrders orders={data.orders} from={period.from} to={period.to} />
    </div>
  );
}