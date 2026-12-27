import { createFileRoute } from "@tanstack/react-router";
import { getAdminStats } from "@/lib/server-fns-admin-stats";
import { periodLabel, readPeriodSearch, resolvePeriod } from "@/lib/period";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PeriodFilter } from "@/components/dashboard/PeriodFilter";
import { AdminStatsPanel } from "@/components/admin/AdminStatsPanel";

export const Route = createFileRoute("/_authed/admin_/statistiques")({
  validateSearch: (search) => ({
    ...readPeriodSearch(search),
    granularite:
      typeof search.granularite === "string" &&
      ["day", "week", "month", "year"].includes(search.granularite)
        ? search.granularite
        : "month",
  }),
  loaderDeps: ({ search }) => ({
    periode: search.periode,
    du: search.du,
    au: search.au,
    granularite: search.granularite,
  }),
  loader: ({ deps }) => {
    const period = resolvePeriod(deps);
    return getAdminStats({
      data: {
        from: period.from || undefined,
        to: period.to || undefined,
        granularite: deps.granularite,
      },
    }).then((data) => ({ data, period }));
  },
  head: () => ({ meta: [{ title: "Statistiques de la plateforme — HANLAN BÉNIN" }] }),
  component: AdminStatsPage,
});

function AdminStatsPage() {
  const { data, period } = Route.useLoaderData();
  const { du, au } = Route.useSearch();

  return (
    <div className="mx-auto w-full max-w-[1100px] px-[var(--s4)] py-[var(--s6)]">
      <Breadcrumbs
        items={[{ label: "Administration", to: "/admin" }, { label: "Statistiques" }]}
      />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.7rem,4vw,2.3rem)]">
        Statistiques de la plateforme
      </h1>
      <PeriodFilter
        du={du}
        au={au}
        from={period.from}
        to={period.to}
        path="/admin/statistiques"
      />
      <div className="mt-[var(--s5)]">
        <AdminStatsPanel data={data} period={{ ...period, display: periodLabel(period) }} />
      </div>
    </div>
  );
}