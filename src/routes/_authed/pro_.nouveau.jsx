import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { VendorApplicationForm } from "@/components/pro/VendorApplicationForm";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const Route = createFileRoute("/_authed/pro_/nouveau")({
  head: () => ({ meta: [{ title: "Enregistrer un point de vente — HANLAN BÉNIN" }] }),
  component: NewVendorPage,
});

function NewVendorPage() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto w-full max-w-[1000px] px-[var(--s4)] py-[var(--s6)]">
      <Breadcrumbs
        items={[
          { label: "Espace professionnel", to: "/pro" },
          { label: "Nouveau point de vente" },
        ]}
      />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.7rem,4vw,2.3rem)]">
        Enregistrer un point de vente
      </h1>
      <p className="mx-auto mt-[var(--s2)] max-w-[640px] text-[0.95rem] text-[var(--gris)]">
        Un même compte peut gérer plusieurs établissements. Chacun garde sa fiche, sa carte, ses
        commandes et ses statistiques.
      </p>
      {/* Le nouveau point de vente arrive en tête de liste : le retour à
          l'espace professionnel l'ouvre directement. */}
      <VendorApplicationForm onCreated={() => navigate({ to: "/pro" })} />
    </div>
  );
}