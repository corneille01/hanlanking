import { lazy, Suspense } from "react";
import { ClientOnly, createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Image } from "@/components/ui/image";
import { MediaFrame } from "@/components/MediaFrame";
import { getVendor } from "@/lib/server-fns";
import { getVendorReviews } from "@/lib/server-fns-reviews";
import { formatHeure } from "@/lib/format";
import { Stars } from "@/components/reviews/Stars";
import { VendorReviews } from "@/components/reviews/VendorReviews";
import { OpenTag } from "@/components/OpenTag";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { FourneePill } from "@/components/FourneePill";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { StructuredData } from "@/components/StructuredData";
import { MenuComposer } from "@/components/vendors/MenuComposer";
import { ReportDialog } from "@/components/vendors/ReportDialog";
import { FavoriteButton } from "@/components/FavoriteButton";
import { ShareButton } from "@/components/ShareButton";
import { CrownBadge } from "@/components/CrownBadge";
import { HanlanText } from "@/components/HanlanTerm";

const VendorMap = lazy(() => import("@/components/vendors/VendorMap"));

const MapFallback = () => (
  <div className="h-[300px] w-full border border-[var(--filet)] bg-[var(--cendre-2)]" />
);

const summaryOf = (vendor) =>
  (vendor.tagline || vendor.description || "").replace(/\s+/g, " ").trim().slice(0, 155);

export const Route = createFileRoute("/_site/vendeurs/$slug")({
  validateSearch: (search) => ({
    part: typeof search.part === "string" && search.part ? search.part : undefined,
  }),
  loader: async ({ params }) => {
    const data = await getVendor({ data: { slug: params.slug } });
    if (!data) throw notFound();
    const reviews = await getVendorReviews({ data: { vendor_id: data.vendor.id } });
    return { ...data, reviews };
  },
  head: ({ loaderData }) => {
    const vendor = loaderData?.vendor;
    if (!vendor) {
      return { meta: [{ title: "Professionnel du HANLAN — HANLAN BÉNIN" }] };
    }
    const title = `${vendor.name} — HANLAN à ${vendor.commune}`;
    return {
      meta: [
        { title: `${title} — HANLAN BÉNIN` },
        { name: "description", content: summaryOf(vendor) },
        { property: "og:title", content: title },
        { property: "og:description", content: summaryOf(vendor) },
        { property: "og:type", content: "website" },
        ...(vendor.image_url ? [{ property: "og:image", content: vendor.image_url }] : []),
      ],
      links: [{ rel: "canonical", href: `/vendeurs/${vendor.slug}` }],
    };
  },
  component: VendorPage,
});

function VendorPage() {
  const { vendor, products, lexicon, reviews } = Route.useLoaderData();
  const { part } = Route.useSearch();
  const since = vendor.fournee_at ? formatHeure(vendor.fournee_at) : null;
  const cover = vendor.cover_image_url || vendor.image_url;
  const hasGeo = Boolean(vendor.latitude && vendor.longitude);

  return (
    <div className="u-container pt-[var(--s5)] pb-[104px] justifie lg:pb-[var(--s5)]">
      <Breadcrumbs
        items={[
          { label: "Professionnels", to: "/vendeurs" },
          {
            label: vendor.commune,
            to: "/vendeurs",
            search: { commune: vendor.commune },
          },
          { label: vendor.name },
        ]}
      />

      <header className="mt-[var(--s3)]">
        <div className="relative aspect-[16/10] overflow-hidden bg-[var(--cendre-2)] sm:aspect-[21/9]">
          <Image
            src={cover}
            alt={vendor.image_alt || vendor.name}
            fittingType="fill"
            className="h-full w-full object-cover"
          />
          {vendor.is_open && since ? (
            <div className="absolute left-[var(--s3)] top-[var(--s3)]">
              <FourneePill since={since} onImage />
            </div>
          ) : null}
        </div>

        <div className="mt-[var(--s4)] flex flex-col gap-[var(--s3)] sm:flex-row sm:items-start">
          <div className="h-[88px] w-[88px] shrink-0 overflow-hidden border border-[var(--filet)] bg-[var(--surface)]">
            <Image
              src={vendor.image_url}
              alt={vendor.image_alt || vendor.name}
              fittingType="fill"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-titre text-[clamp(1.7rem,4.2vw,2.4rem)]">{vendor.name}</h1>
            {vendor.tagline ? (
              <p className="mt-[var(--s1)] text-[1rem] text-[var(--gris)]">{vendor.tagline}</p>
            ) : null}
            <div className="mt-[var(--s3)] flex flex-wrap items-center gap-x-[var(--s3)] gap-y-[var(--s2)]">
              <OpenTag vendor={vendor} />
              {vendor.verified ? <VerifiedBadge /> : null}
              <span className="text-[0.9rem] text-[var(--gris)]">
                {vendor.commune}
                {vendor.quartier ? ` · ${vendor.quartier}` : ""}
              </span>
            </div>
            <a
              href="#avis"
              className="mt-[var(--s2)] inline-flex min-h-[var(--cible-min)] items-center"
              aria-label="Voir la section des avis"
            >
              <Stars value={reviews.avg} count={reviews.count} />
            </a>
            {vendor.crown_earn ? (
              <div className="mt-[var(--s3)]">
                <CrownBadge rewards={vendor.crown_rewards_available} />
              </div>
            ) : null}
            <div className="mt-[var(--s3)] flex flex-wrap items-center gap-[var(--s2)]">
              <FavoriteButton vendorId={vendor.id} name={vendor.name} />
              <ShareButton
                path={`/vendeurs/${vendor.slug}`}
                title={vendor.name}
                text={vendor.tagline || `HANLAN à ${vendor.commune}`}
              />
            </div>
          </div>
        </div>
      </header>

      <div className="mt-[var(--s5)] grid gap-[var(--s5)] lg:grid-cols-[1.5fr_1fr] lg:items-start">
        <section aria-labelledby="presentation-titre">
          <h2 id="presentation-titre" className="font-titre text-[1.3rem]">
            La maison
          </h2>
          {vendor.description ? (
            <p className="multiligne mt-[var(--s2)]">{vendor.description}</p>
          ) : (
            <p className="mt-[var(--s2)] text-[var(--gris)]">
              Ce professionnel n'a pas encore rédigé sa présentation.
            </p>
          )}

          <dl className="mt-[var(--s4)] grid gap-[var(--s2)] text-[0.95rem] sm:grid-cols-2">
            {vendor.hours ? (
              <div>
                <dt className="font-bold">Horaires</dt>
                <dd className="text-[var(--gris)]">{vendor.hours}</dd>
              </div>
            ) : null}
            {vendor.closed_days ? (
              <div>
                <dt className="font-bold">Fermeture</dt>
                <dd className="text-[var(--gris)]">{vendor.closed_days}</dd>
              </div>
            ) : null}
            {vendor.landmark ? (
              <div>
                <dt className="font-bold">Repère d'accès</dt>
                <dd className="text-[var(--gris)]">{vendor.landmark}</dd>
              </div>
            ) : null}
            <div>
              <dt className="font-bold">Réception</dt>
              <dd className="text-[var(--gris)]">
                {[
                  vendor.offers_pickup ? "retrait sur place" : null,
                  vendor.offers_delivery ? "remise à votre livreur" : null,
                ]
                  .filter(Boolean)
                  .join(" · ") || "à confirmer avec le professionnel"}
              </dd>
            </div>
            {vendor.prep_minutes ? (
              <div>
                <dt className="font-bold">Préparation</dt>
                <dd className="text-[var(--gris)]">environ {vendor.prep_minutes} minutes</dd>
              </div>
            ) : null}
            {vendor.min_order_xof ? (
              <div>
                <dt className="font-bold">Minimum de commande</dt>
                <dd className="text-[var(--gris)]">
                  {new Intl.NumberFormat("fr-FR").format(vendor.min_order_xof)} FCFA
                </dd>
              </div>
            ) : null}
          </dl>

          {hasGeo ? (
            <div className="mt-[var(--s5)]">
              <h2 className="font-titre text-[1.15rem]">Où le trouver</h2>
              <div className="mt-[var(--s2)] overflow-hidden border border-[var(--filet)]">
                <ClientOnly fallback={<MapFallback />}>
                  <Suspense fallback={<MapFallback />}>
                    <VendorMap vendor={vendor} />
                  </Suspense>
                </ClientOnly>
              </div>
            </div>
          ) : null}
        </section>

        <aside className="card p-[var(--s4)]">
          <h2 className="font-titre text-[1.15rem]">Commander</h2>
          <p className="mt-[var(--s2)] text-[0.92rem]">
            <HanlanText>
              Composez votre carte juste en dessous : montant de hanlan grillée, de kpètè et de sauce
              kpètèssin, garnitures, accompagnements puis boissons. Le total s'affiche au fur et à
              mesure.
            </HanlanText>
          </p>
          <a href="#carte" className="btn btn-primary mt-[var(--s4)] w-full">
            <i className="fa-solid fa-utensils" aria-hidden="true" />
            Voir la carte
          </a>
          <p className="aide mt-[var(--s3)]">
            <i className="fa-solid fa-comment-dots mr-[var(--s2)]" aria-hidden="true" />
            Les échanges avec le professionnel passent par la messagerie de la commande. Aucun
            numéro personnel n'est publié.
          </p>
          <div className="mt-[var(--s3)]">
            <ReportDialog vendor={vendor} />
          </div>
        </aside>
      </div>

      {vendor.video_url || vendor.promo_image_url ? (
        <section aria-labelledby="medias-titre" className="mt-[var(--s5)]">
          <h2 id="medias-titre" className="font-titre text-[1.15rem]">
            En images
          </h2>
          <div className="mt-[var(--s2)] grid gap-[var(--s3)] sm:grid-cols-2">
            {vendor.video_url ? (
              <MediaFrame
                kind="video"
                src={vendor.video_url}
                alt={vendor.video_alt || `Vidéo de présentation de ${vendor.name}`}
                poster={vendor.image_url}
              />
            ) : null}
            {vendor.promo_image_url ? (
              <MediaFrame
                src={vendor.promo_image_url}
                alt={vendor.promo_image_alt || `Visuel promotionnel de ${vendor.name}`}
              />
            ) : null}
          </div>
        </section>
      ) : null}

      <section id="carte" aria-labelledby="carte-titre" className="mt-[var(--s6)] scroll-mt-[84px]">
        <h2 id="carte-titre" className="font-titre text-[clamp(1.4rem,3.4vw,1.9rem)]">
          La carte
        </h2>
        <p className="mt-[var(--s2)]">
          Une seule composition pour toute l'offre du professionnel. Tous les articles contiennent du
          porc sauf mention contraire.
        </p>
        <div className="mt-[var(--s4)]">
          <MenuComposer vendor={vendor} products={products} lexicon={lexicon} focusPart={part} />
        </div>
      </section>

      <VendorReviews vendor={vendor} data={reviews} />

      <p className="mt-[var(--s6)] border-t border-[var(--filet)] pt-[var(--s3)] text-[0.85rem] text-[var(--gris)]">
        <Link to="/vendeurs" className="lien">
          Revenir à l'annuaire des professionnels
        </Link>
        {vendor.is_demo ? " · Cette fiche est une fiche de démonstration, elle ne représente pas un professionnel réel." : ""}
      </p>

      <StructuredData
        build={(origin) => ({
          "@context": "https://schema.org",
          "@type": "Restaurant",
          name: vendor.name,
          description: vendor.description || vendor.tagline || "",
          url: `${origin}/vendeurs/${vendor.slug}`,
          servesCuisine: "Cuisine béninoise",
          priceRange: "FCFA",
          ...(vendor.image_url ? { image: vendor.image_url } : {}),
          ...(vendor.hours ? { openingHours: vendor.hours } : {}),
          address: {
            "@type": "PostalAddress",
            streetAddress: [vendor.quartier, vendor.landmark].filter(Boolean).join(", "),
            addressLocality: vendor.commune,
            addressRegion: vendor.department || "",
            addressCountry: "BJ",
          },
          ...(hasGeo
            ? {
                geo: {
                  "@type": "GeoCoordinates",
                  latitude: vendor.latitude,
                  longitude: vendor.longitude,
                },
              }
            : {}),
        })}
      />
    </div>
  );
}
