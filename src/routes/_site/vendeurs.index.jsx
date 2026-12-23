import { createFileRoute, Link } from "@tanstack/react-router";
import { listVendors } from "@/lib/server-fns";
import { VendorCard } from "@/components/VendorCard";
import { VendorFilters } from "@/components/vendors/VendorFilters";
import { EmptyState } from "@/components/EmptyState";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const Route = createFileRoute("/_site/vendeurs/")({
  validateSearch: (search) => ({
    q: typeof search.q === "string" && search.q ? search.q : undefined,
    commune: typeof search.commune === "string" && search.commune ? search.commune : undefined,
    mode:
      search.mode === "retrait" || search.mode === "livraison" ? search.mode : undefined,
    accessible: search.accessible === true ? true : undefined,
    open: search.open === true ? true : undefined,
  }),
  // Dépendances explicites : la clé de chargement de la page ne dépend que des
  // filtres connus, jamais des paramètres ajoutés à l'adresse par un tiers.
  loaderDeps: ({ search }) => ({
    q: search.q,
    commune: search.commune,
    mode: search.mode,
    accessible: search.accessible === true ? true : undefined,
    open: search.open === true ? true : undefined,
  }),
  loader: ({ deps }) => listVendors({ data: deps }),
  head: () => ({
    meta: [
      { title: "Annuaire des professionnels du hanlan — HANLAN BÉNIN" },
      {
        name: "description",
        content:
          "Recherchez un professionnel du porc grillé par commune, quartier ou mode de réception, et consultez sa fiche.",
      },
    ],
  }),
  component: VendorsPage,
});

function VendorsPage() {
  const { vendors, communes } = Route.useLoaderData();
  const search = Route.useSearch();

  return (
    <div className="u-container py-[var(--s6)]">
      <Breadcrumbs
        items={[
          { label: "Professionnels" },
          ...(search.commune ? [{ label: search.commune }] : []),
        ]}
      />

      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.9rem,4.4vw,2.8rem)]">
        Trouver un professionnel
      </h1>
      <p className="justifie mesure mt-[var(--s2)] text-[var(--gris)]">
        L'annuaire se consulte sans compte. Les filtres restent dans l'adresse de la page, vous
        pouvez donc partager un résultat ou revenir en arrière sans rien perdre.
      </p>

      <div className="mt-[var(--s5)]">
        <VendorFilters communes={communes} search={search} count={vendors.length} />
      </div>

      {vendors.length ? (
        <div className="mt-[var(--s5)] grid gap-[var(--s4)] sm:grid-cols-2 lg:grid-cols-3">
          {vendors.map((vendor) => (
            <VendorCard key={vendor.id} vendor={vendor} />
          ))}
        </div>
      ) : (
        <div className="mt-[var(--s5)]">
          <EmptyState
            title="Aucun résultat pour le moment"
            text="Élargissez la recherche : changez de commune, retirez le mode de réception ou effacez le mot-clé."
            action={
              <Link to="/vendeurs" className="btn btn-primary">
                Effacer les filtres
              </Link>
            }
          />
        </div>
      )}

      <p className="mt-[var(--s6)] border-t border-[var(--filet)] pt-[var(--s4)] text-[0.85rem] text-[var(--gris)]">
        Les fiches portant la mention « Démo » sont des exemples fictifs utilisés pendant la
        construction de la plateforme. Aucune ne représente un professionnel réel.
      </p>
    </div>
  );
}