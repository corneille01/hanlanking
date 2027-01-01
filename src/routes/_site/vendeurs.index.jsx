import { lazy, Suspense, useEffect, useState } from "react";
import { ClientOnly, createFileRoute, Link } from "@tanstack/react-router";
import { listVendors } from "@/lib/server-fns";
import { distanceKm, formatDistance } from "@/lib/distance";
import { CROWN_VALIDITY_DAYS } from "@/lib/crowns";
import { VendorCard } from "@/components/VendorCard";
import { VendorFilters } from "@/components/vendors/VendorFilters";
import { EmptyState } from "@/components/EmptyState";
import { Breadcrumbs } from "@/components/Breadcrumbs";

const VendorsMap = lazy(() => import("@/components/vendors/VendorsMap"));

const MapFallback = () => (
  <div className="h-[320px] w-full border border-[var(--filet)] bg-[var(--cendre-2)]" />
);

export const Route = createFileRoute("/_site/vendeurs/")({
  validateSearch: (search) => ({
    q: typeof search.q === "string" && search.q ? search.q : undefined,
    city: typeof search.city === "string" && search.city ? search.city : undefined,
    quartier: typeof search.quartier === "string" && search.quartier ? search.quartier : undefined,
    commune: typeof search.commune === "string" && search.commune ? search.commune : undefined,
    category:
      typeof search.category === "string" && search.category ? search.category : undefined,
    mode:
      search.mode === "retrait" || search.mode === "livraison" ? search.mode : undefined,
    accessible: search.accessible === true ? true : undefined,
    open: search.open === true ? true : undefined,
    crowns: search.crowns === true ? true : undefined,
    crown_rewards: search.crown_rewards === true ? true : undefined,
  }),
  // Dépendances explicites : la clé de chargement de la page ne dépend que des
  // filtres connus, jamais des paramètres ajoutés à l'adresse par un tiers.
  loaderDeps: ({ search }) => ({
    q: search.q,
    city: search.city,
    quartier: search.quartier,
    commune: search.commune,
    category: search.category,
    mode: search.mode,
    accessible: search.accessible === true ? true : undefined,
    open: search.open === true ? true : undefined,
    crowns: search.crowns === true ? true : undefined,
    crown_rewards: search.crown_rewards === true ? true : undefined,
  }),
  loader: ({ deps }) => listVendors({ data: deps }),
  head: () => ({
    meta: [
      { title: "Annuaire des professionnels du HANLAN — HANLAN BÉNIN" },
      {
        name: "description",
        content:
          "Recherchez un professionnel du porc grillé par ville, quartier, commune ou catégorie de produits, sur carte et en liste.",
      },
    ],
  }),
  component: VendorsPage,
});

function VendorsPage() {
  const { vendors, cities, quartiers } = Route.useLoaderData();
  const search = Route.useSearch();
  const [selected, setSelected] = useState(null);
  const [origin, setOrigin] = useState(null);
  const [geoMessage, setGeoMessage] = useState("");

  // Après toute recherche ou tout filtre, amène aux résultats sans repasser par le haut.
  const firstId = vendors[0]?.id;
  const filters = JSON.stringify(search);
  useEffect(() => {
    if (filters === "{}" || !firstId) return undefined;
    // Laisse le temps à la liste déroulante de se refermer.
    const timer = setTimeout(() => {
      document.getElementById(`vendeur-${firstId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 500);
    return () => clearTimeout(timer);
  }, [filters, firstId]);

  const locate = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoMessage("La géolocalisation n'est pas disponible sur cet appareil.");
      return;
    }
    setGeoMessage("Recherche de votre position…");
    navigator.geolocation.getCurrentPosition(
      (result) => {
        setOrigin([result.coords.latitude, result.coords.longitude]);
        setGeoMessage("Résultats triés du plus proche au plus éloigné.");
      },
      () => setGeoMessage("Position refusée ou indisponible. Le tri par distance est désactivé."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  // « Autour de moi » : seuls les points de vente à moins de 10 km restent affichés.
  let listed = origin
    ? vendors
        .map((vendor) => ({
          ...vendor,
          distance:
            Number(vendor.latitude) && Number(vendor.longitude)
              ? distanceKm(origin, [Number(vendor.latitude), Number(vendor.longitude)])
              : null,
        }))
        .sort((a, b) => (a.distance ?? Number.POSITIVE_INFINITY) - (b.distance ?? Number.POSITIVE_INFINITY))
    : vendors.map((vendor) => ({ ...vendor, distance: null }));

  // À moins de 10 km s'il y en a, sinon les plus proches : jamais une page vide.
  const nearby = origin ? listed.filter((vendor) => vendor.distance !== null && vendor.distance <= 10) : [];
  if (nearby.length) listed = nearby;
  const nearestId = origin ? listed[0]?.id : null;
  useEffect(() => {
    if (nearestId) document.getElementById(`vendeur-${nearestId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [nearestId]);

  const focusVendor = (id) => {
    setSelected(id);
    const target = document.getElementById(`vendeur-${id}`);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
  };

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
        Commencez par votre ville ou votre quartier. L'annuaire se consulte sans compte et les
        filtres restent dans l'adresse de la page : vous pouvez partager un résultat.
      </p>

      <div className="mt-[var(--s5)]">
        <VendorFilters
          cities={cities || []}
          quartiers={quartiers || []}
          search={search}
          count={vendors.length}
          onLocate={locate}
          geoMessage={geoMessage}
        />
      </div>

      {vendors.length ? (
        <>
          <div className="mt-[var(--s4)]">
            <ClientOnly fallback={<MapFallback />}>
              <Suspense fallback={<MapFallback />}>
                <VendorsMap
                  vendors={vendors}
                  selectedId={selected}
                  onSelect={focusVendor}
                />
              </Suspense>
            </ClientOnly>
          </div>

          <div className="mt-[var(--s5)] grid gap-[var(--s4)] sm:grid-cols-2 lg:grid-cols-3">
            {listed.map((vendor) => (
              <div
                key={vendor.id}
                id={`vendeur-${vendor.id}`}
                onMouseEnter={() => setSelected(vendor.id)}
                className={
                  selected === vendor.id ? "outline outline-2 outline-[var(--braise)]" : ""
                }
              >
                <VendorCard
                  vendor={vendor}
                  distance={vendor.distance === null ? null : formatDistance(vendor.distance)}
                />
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="mt-[var(--s5)]">
          <EmptyState
            title="Aucun résultat pour le moment"
            text="Élargissez la recherche : changez de ville, retirez la catégorie ou effacez le mot-clé."
            action={
              <Link to="/vendeurs" className="btn btn-primary">
                Effacer les filtres
              </Link>
            }
          />
        </div>
      )}

      <div className="mt-[var(--s6)] space-y-[var(--s2)] border-t border-[var(--filet)] pt-[var(--s4)] text-[0.85rem] text-[var(--gris)]">
        <p>
          <strong className="text-[var(--charbon)]">Programme Roi cochon :</strong> chez les
          professionnels portant le badge, 1 000 FCFA d'achats réellement payés donnent 1 couronne.
          Les couronnes sont{" "}
          <strong className="text-[var(--charbon)]">valables {CROWN_VALIDITY_DAYS} jours</strong>, se
          cumulent chez tous les partenaires et s'échangent contre une boisson locale, une portion
          d'akassa ou une boule de piron. Elles n'ont aucune valeur monétaire.{" "}
          <Link to="/couronnes" className="lien">
            Comprendre le programme
          </Link>
        </p>
        <p>
          Les fiches portant la mention « Démo » sont des exemples fictifs utilisés pendant la
          construction de la plateforme. Aucune ne représente un professionnel réel.
        </p>
      </div>
    </div>
  );
}
