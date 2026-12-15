import { createFileRoute } from "@tanstack/react-router";
import { getProSpace } from "@/lib/server-fns";
import { ProDashboard } from "@/components/pro/ProDashboard";
import { VendorApplicationForm } from "@/components/pro/VendorApplicationForm";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const Route = createFileRoute("/_authed/pro")({
  loader: () => getProSpace(),
  head: () => ({ meta: [{ title: "Espace professionnel — HANLAN BÉNIN" }] }),
  component: ProPage,
});

function ProPage() {
  const data = Route.useLoaderData();

  return (
    <div className="mx-auto w-full max-w-[1000px] px-[var(--s4)] py-[var(--s6)]">
      <Breadcrumbs items={[{ label: "Espace professionnel" }]} />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.7rem,4vw,2.3rem)]">Espace professionnel</h1>
      {data.vendor ? <ProDashboard data={data} /> : <VendorApplicationForm />}
    </div>
  );
}