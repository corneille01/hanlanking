import { lazy, Suspense } from "react";
import { ClientOnly, createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Image } from "@/components/ui/image";
import { getVendor } from "@/lib/server-fns";
import { formatXof, formatHeure } from "@/lib/format";
import { OpenTag } from "@/components/OpenTag";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { FourneePill } from "@/components/FourneePill";
import { MenuPicker } from "@/components/vendors/MenuPicker";
import { ReportDialog } from "@/components/vendors/ReportDialog";

const VendorMap = lazy(() => import("@/components/vendors/VendorMap"));

const BASE_LABELS = {
  viande: "Viande grillée",
  kpete: "Kpètè",
  sans_viande: "Sans viande",
};

const MapFallback = () => (
  <div className="h-[300px] w-full border border-[var(--filet)] bg-[var(--cendre-2)]" />
);

export const Route = createFileRoute("/_site/vendeurs/$slug")({
  loader: async ({ params }) => {
    const data = await getVendor({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? `${loaderData.vendor.name} — HANLAN BÉNIN`
          : "Fiche professionnel — HANLAN BÉNIN",
      },
      {
        name: "description",
        content: loaderData
          ? `${loaderData.vendor.name}, ${loaderData.vendor.commune}. ${loaderData.vendor.tagline || ""}`
          : "Fiche professionnel du hanlan.",
      },
    ],
  }),
  component: VendorPage,
});

function VendorPage() {
  const { vendor, products, options } = Route.useLoaderData();
  const fournee = formatHeure(vendor.fournee_at);
  const hasCoords = vendor.latitude != null && vendor.longitude != null;

  return (
    <div className="u-container py-[var(--s6)]">
      <nav aria-label="Fil d'Ariane" className="text-[0.9rem] text-[var(--gris)]">
        <Link to="/" className="hover:underline">
          Accueil
        </Link>
        <span aria-hidden="true"> / </span>
        <Link to="/vendeurs" className="hover:underline">
          Annuaire
        </Link>
        <span aria-hidden="true"> / </span>
        <span>{vendor.name}</span>
      </nav>

      <div className="mt-[var(--s4)] grid gap-[var(--s5)] lg:grid-cols-[1.1fr_1fr] lg:items-start">
        <div className="aspect-[4/3] overflow-hidden bg-[var(--cendre-2)]">
          <Image
            src={vendor.image_url}
            alt={vendor.image_alt || vendor.name}
            fittingType="fill"
            className="h-full w-full object-cover"
          />
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-[var(--s3)]">
            <OpenTag open={vendor.is_open} />
            {vendor.verified ? <VerifiedBadge /> : null}
            {vendor.is_demo ? (
              <span className="bg-[var(--gari)] px-[var(--s2)] py-[2px] text-[0.75rem] font-bold text-[var(--sur-gari)]">
                Fiche de démonstration
              </span>
            ) : null}
          </div>

          <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.8rem,4vw,2.6rem)]">{vendor.name}</h1>
          <p className="mt-[var(--s2)] text-[var(--gris)]">
            {vendor.commune}
            {vendor.quartier ? ` · ${vendor.quartier}` : ""}
            {vendor.landmark ? ` · ${vendor.landmark}` : ""}
          </p>

          {vendor.is_open && fournee ? (
            <div className="mt-[var(--s3)]">
              <FourneePill since={`mise à jour à ${fournee}`} />
            </div>
          ) : null}

          <p className="mesure mt-[var(--s4)]">{vendor.description}</p>

          <dl className="mt-[var(--s5)] grid gap-[var(--s3)] border-t border-[var(--filet)] pt-[var(--s4)] text-[0.95rem] sm:grid-cols-2">
            <div>
              <dt className="font-bold">Horaires déclarés</dt>
              <dd className="text-[var(--gris)]">{vendor.hours || "Non renseignés"}</dd>
            </div>
            <div>
              <dt className="font-bold">Jours de fermeture</dt>
              <dd className="text-[var(--gris)]">{vendor.closed_days || "Non renseignés"}</dd>
            </div>
            <div>
              <dt className="font-bold">Modes de réception</dt>
              <dd className="text-[var(--gris)]">
                {[
                  vendor.offers_pickup ? "Retrait sur place" : null,
                  vendor.offers_delivery ? "Livraison" : null,
                ]
                  .filter(Boolean)
                  .join(" · ") || "À confirmer"}
              </dd>
            </div>
            <div>
              <dt className="font-bold">Contact</dt>
              <dd className="text-[var(--gris)]">
                Par la messagerie interne, dès votre commande validée
              </dd>
            </div>
            {vendor.offers_delivery ? (
              <div className="sm:col-span-2">
                <dt className="font-bold">Remise au livreur</dt>
                <dd className="text-[var(--gris)]">
                  Vous envoyez votre propre livreur : le professionnel lui remet la commande contre
                  le code de retrait. Aucun frais de livraison n'est prélevé par la plateforme.
                </dd>
              </div>
            ) : null}
          </dl>

          {vendor.accessibility?.length ? (
            <div className="mt-[var(--s4)] border border-[var(--filet)] p-[var(--s3)]">
              <h2 className="font-titre text-[1rem]">Accessibilité du lieu — déclarée par le vendeur</h2>
              <ul className="mt-[var(--s2)] flex flex-wrap gap-x-[var(--s4)] gap-y-[var(--s1)] text-[0.9rem] text-[var(--gris)]">
                {vendor.accessibility.map((item) => (
                  <li key={item} className="flex items-center gap-[var(--s2)]">
                    <i className="fa-solid fa-check text-[var(--piment)]" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-[var(--s4)] flex flex-wrap gap-[var(--s2)]">
            <span className="inline-flex min-h-[var(--cible-min)] items-center gap-[var(--s2)] border border-[var(--filet)] px-[var(--s3)] text-[0.9rem] text-[var(--gris)]">
              <i className="fa-solid fa-comment-dots" aria-hidden="true" />
              Échanges dans l'application
            </span>
            <ReportDialog vendor={vendor} />
          </div>

          <p className="aide mt-[var(--s4)]">
            {vendor.verified
              ? "Profil vérifié : identité, activité, adresse et téléphone contrôlés. Ce badge ne remplace pas un contrôle sanitaire."
              : "Profil référencé : informations déclarées par le professionnel, non encore contrôlées par l'équipe."}
          </p>
        </div>
      </div>

      {hasCoords ? (
        <section className="mt-[var(--s7)]" aria-labelledby="acces-titre">
          <h2 id="acces-titre" className="font-titre text-[1.5rem]">
            Accès au point de vente
          </h2>
          <p className="mt-[var(--s2)] text-[var(--gris)]">
            {vendor.commune}
            {vendor.quartier ? ` · ${vendor.quartier}` : ""}
            {vendor.landmark ? ` · ${vendor.landmark}` : ""}
          </p>
          <div className="mt-[var(--s4)]">
            <ClientOnly fallback={<MapFallback />}>
              <Suspense fallback={<MapFallback />}>
                <VendorMap vendor={vendor} />
              </Suspense>
            </ClientOnly>
          </div>
        </section>
      ) : null}

      <section className="mt-[var(--s7)]" aria-labelledby="carte-titre">
        <h2 id="carte-titre" className="font-titre text-[1.5rem]">
          La carte
        </h2>
        <p className="mt-[var(--s2)] text-[var(--gris)]">
          Tous les articles contiennent du porc sauf mention contraire. Les accompagnements et
          sauces sont déclarés par le professionnel.
        </p>

        {products.length ? (
          <div className="mt-[var(--s5)] grid gap-[var(--s4)] sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => {
              const productOptions = options.filter((option) => option.product_id === product.id);
              const included = productOptions.filter((option) => (option.included_qty || 0) > 0);
              return (
                <article key={product.id} className="card flex flex-col">
                  <div className="aspect-[4/3] overflow-hidden bg-[var(--cendre-2)]">
                    <Image
                      src={product.image_url}
                      alt={product.image_alt || product.name}
                      fittingType="fill"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-[var(--s4)]">
                    <h3 className="font-titre text-[1.1rem]">{product.name}</h3>
                    <p className="mt-[var(--s1)] text-[0.9rem] text-[var(--gris)]">
                      {product.description}
                    </p>
                    {product.category === "menu" && product.base_type ? (
                      <p className="mt-[var(--s2)] text-[0.8rem] font-bold text-[var(--kpete)]">
                        {BASE_LABELS[product.base_type] || product.base_type}
                      </p>
                    ) : null}
                    <p className="mt-[var(--s3)] font-bold">
                      {product.category === "menu"
                        ? `Dès ${formatXof(product.price_xof)}`
                        : formatXof(product.price_xof)}
                    </p>
                    {included.length ? (
                      <p className="mt-[var(--s1)] text-[0.85rem] text-[var(--gris)]">
                        Inclus : {included.map((option) => option.name).join(" · ")}
                      </p>
                    ) : null}
                    {product.contains_pork ? (
                      <p className="mt-[var(--s1)] text-[0.8rem] font-bold text-[var(--kpete)]">
                        Contient du porc
                      </p>
                    ) : null}
                    <div className="mt-auto pt-[var(--s4)]">
                      {product.is_available === false ? (
                        <p className="border border-[var(--filet)] p-[var(--s2)] text-center text-[0.9rem] text-[var(--gris)]">
                          Indisponible aujourd'hui
                        </p>
                      ) : (
                        <MenuPicker product={product} options={productOptions} vendor={vendor} />
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="mt-[var(--s4)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
            La carte de ce professionnel n'est pas encore publiée.
          </p>
        )}
      </section>
    </div>
  );
}