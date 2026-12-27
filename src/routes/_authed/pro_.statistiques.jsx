import { createFileRoute, Link } from "@tanstack/react-router";
import { getProStats } from "@/lib/server-fns-pro-stats";
import { periodLabel, readPeriodSearch, resolvePeriod } from "@/lib/period";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PeriodFilter } from "@/components/dashboard/PeriodFilter";
import { ProStatsPanel } from "@/components/pro/ProStatsPanel";

export const Route = createFileRoute("/_authed/pro_/statistiques")({
  validateSearch: (search) => ({
    ...readPeriodSearch(search),
    pdv: typeof search.pdv === "string" && search.pdv ? search.pdv : undefined,
  }),
  loaderDeps: ({ search }) => ({ pdv: search.pdv, periode: search.periode, du: search.du, au: search.au }),
  loader: ({ deps }) => {
    const period = resolvePeriod(deps);
    return getProStats({
      data: { vendor_id: deps.pdv, from: period.from || undefined, to: period.to || undefined },
    }).then((data) => ({ data, period }));
  },
  head: () => ({ meta: [{ title: "Statistiques — HANLAN BÉNIN" }] }),
  component: ProStatsPage,
});

function ProStatsPage() {
  const { data, period } = Route.useLoaderData();
  const { periode, du, au, pdv } = Route.useSearch();

  return (
    <div className="mx-auto w-full max-w-[1100px] px-[var(--s4)] py-[var(--s6)]">
      <Breadcrumbs
        items={[
          { label: "Espace professionnel", to: "/pro" },
          { label: "Statistiques" },
        ]}
      />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.7rem,4vw,2.3rem)]">
        Mes statistiques
      </h1>
      <p className="mx-auto mt-[var(--s2)] max-w-[640px] text-[0.95rem] text-[var(--gris)]">
        Tous les chiffres proviennent des commandes réellement enregistrées. Les commandes annulées
        et les remboursements ne sont jamais comptés dans le chiffre d'affaires.
      </p>

      {data.empty ? (
        <p className="mt-[var(--s5)] border border-[var(--filet)] p-[var(--s4)]">
          Vous n'avez pas encore de point de vente.{" "}
          <Link to="/pro/nouveau" className="lien">
            Enregistrer un point de vente
          </Link>
          .
        </p>
      ) : (
        <>
          <div
            className="mt-[var(--s4)] flex flex-wrap justify-center gap-[var(--s2)]"
            aria-label="Point de vente analysé"
          >
            <Link
              to="/pro/statistiques"
              search={{ ...{ periode, du, au }, pdv: undefined }}
              className={
                !pdv ? "btn btn-primary text-[0.85rem]" : "btn btn-outline text-[0.85rem]"
              }
            >
              <i className="fa-solid fa-layer-group" aria-hidden="true" />
              Tous mes établissements
            </Link>
            {data.vendors.map((vendor) => (
              <Link
                key={vendor.id}
                to="/pro/statistiques"
                search={{ ...{ periode, du, au }, pdv: vendor.id }}
                className={
                  pdv === vendor.id
                    ? "btn btn-primary text-[0.85rem]"
                    : "btn btn-outline text-[0.85rem]"
                }
              >
                <i className="fa-solid fa-store" aria-hidden="true" />
                {vendor.name}
              </Link>
            ))}
          </div>

          <PeriodFilter periode={periode} du={du} au={au} path="/pro/statistiques" />

          <div className="mt-[var(--s5)]">
            <ProStatsPanel
              data={data}
              period={{
                from: period.from || undefined,
                to: period.to || undefined,
                display: periodLabel(period),
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}