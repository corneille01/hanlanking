import { createFileRoute } from "@tanstack/react-router";
import { getProSpace } from "@/lib/server-fns";
import { ProDashboard } from "@/components/pro/ProDashboard";
import { VendorApplicationForm } from "@/components/pro/VendorApplicationForm";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const Route = createFileRoute("/_authed/pro")({
  // Le point de vente consulté est porté par l'URL : le propriétaire peut
  // passer de l'un à l'autre sans perdre son contexte.
  validateSearch: (search) => ({
    pdv: typeof search.pdv === "string" && search.pdv ? search.pdv : undefined,
  }),
  loaderDeps: ({ search }) => ({ pdv: search.pdv }),
  loader: ({ deps }) => getProSpace({ data: { vendor_id: deps.pdv } }),
  head: () => ({ meta: [{ title: "Espace professionnel — HANLAN BÉNIN" }] }),
  component: ProPage,
});

function ProPage() {
  const data = Route.useLoaderData();

  return (
    <div className="mx-auto w-full max-w-[1000px] px-[var(--s4)] py-[var(--s6)]">
      <Breadcrumbs items={[{ label: "Espace professionnel" }]} />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.7rem,4vw,2.3rem)]">
        Espace professionnel
      </h1>
      {data.vendor ? <ProDashboard data={data} /> : <VendorApplicationForm />}
    </div>
  );
}