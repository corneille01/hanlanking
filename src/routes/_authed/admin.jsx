import { createFileRoute } from "@tanstack/react-router";
import { getAdminOverview } from "@/lib/server-fns";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const Route = createFileRoute("/_authed/admin")({
  loader: () => getAdminOverview(),
  head: () => ({ meta: [{ title: "Administration — HANLAN BÉNIN" }] }),
  component: AdminPage,
});

function AdminPage() {
  const data = Route.useLoaderData();
  return (
    <div className="mx-auto w-full max-w-[1100px] px-[var(--s4)] py-[var(--s6)]">
      <Breadcrumbs items={[{ label: "Administration" }]} />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.7rem,4vw,2.3rem)]">Administration</h1>
      <p className="mt-[var(--s2)] text-[var(--gris)]">
        Validation des profils, suivi des commandes et traitement des signalements.
      </p>
      <AdminDashboard data={data} />
    </div>
  );
}