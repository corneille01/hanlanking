import { createFileRoute, Link } from "@tanstack/react-router";
import { getAdminOverview } from "@/lib/server-fns";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const Route = createFileRoute("/_authed/admin")({
  loader: () => getAdminOverview(),
  head: () => ({ meta: [{ title: "Administration — HANLAN BÉNIN", name: "robots", content: "noindex" }] }),
  errorComponent: AdminDenied,
  component: AdminPage,
});

/** Le contrôle réel est fait côté serveur ; cet écran ne fait qu'expliquer le refus. */
function AdminDenied() {
  return (
    <div className="mx-auto w-full max-w-[640px] px-[var(--s4)] py-[var(--s6)]">
      <h1 className="font-titre text-[clamp(1.5rem,4vw,2rem)]">Accès réservé</h1>
      <p className="justifie mt-[var(--s2)] text-[var(--gris)]">
        Cette page est réservée à l'administration de la plateforme. Le contrôle est effectué sur le
        serveur : un compte ordinaire ne peut ni ouvrir cette page ni lire ses données.
      </p>
      <Link to="/compte" className="btn btn-primary mt-[var(--s4)]">
        Retour à mon compte
      </Link>
    </div>
  );
}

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