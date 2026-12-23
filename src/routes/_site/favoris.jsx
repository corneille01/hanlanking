import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { listVendorsByIds } from "@/lib/server-fns";
import { useFavorites } from "@/lib/FavoritesContext";
import { VendorCard } from "@/components/VendorCard";
import { EmptyState } from "@/components/EmptyState";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const Route = createFileRoute("/_site/favoris")({
  head: () => ({
    meta: [
      { title: "Mes favoris — HANLAN BÉNIN" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: FavoritesPage,
});

function FavoritesPage() {
  const { ids, clear } = useFavorites();
  const load = useServerFn(listVendorsByIds);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  // Clé stable : la liste ne se recharge que si les favoris changent réellement.
  const idsKey = ids.join("|");

  useEffect(() => {
    let active = true;
    const wanted = idsKey ? idsKey.split("|") : [];
    if (!wanted.length) {
      setVendors((current) => (current.length ? [] : current));
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    load({ data: { ids: wanted } })
      .then((result) => {
        if (active) setVendors(result.vendors || []);
      })
      .catch(() => {
        if (active) setVendors([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [idsKey, load]);

  return (
    <div className="u-container py-[var(--s6)]">
      <Breadcrumbs items={[{ label: "Mes favoris" }]} />

      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.9rem,4.4vw,2.8rem)]">Mes favoris</h1>
      <p className="justifie mesure mt-[var(--s2)] text-[var(--gris)]">
        Vos favoris restent enregistrés sur cet appareil, sans compte et sans envoi de données
        personnelles.
      </p>

      {loading ? (
        <p className="mt-[var(--s5)] text-[var(--gris)]" role="status">
          Chargement de vos favoris…
        </p>
      ) : vendors.length ? (
        <>
          <div className="mt-[var(--s5)] grid gap-[var(--s4)] sm:grid-cols-2 lg:grid-cols-3">
            {vendors.map((vendor) => (
              <VendorCard key={vendor.id} vendor={vendor} />
            ))}
          </div>
          <button type="button" className="btn btn-quiet mt-[var(--s5)]" onClick={clear}>
            <i className="fa-solid fa-trash-can" aria-hidden="true" />
            Vider mes favoris
          </button>
        </>
      ) : (
        <div className="mt-[var(--s5)]">
          <EmptyState
            title="Aucun favori pour le moment"
            text="Touchez le cœur sur une fiche professionnel pour la retrouver ici, même après avoir fermé le site."
            action={
              <Link to="/vendeurs" className="btn btn-primary">
                Parcourir l'annuaire
              </Link>
            }
          />
        </div>
      )}
    </div>
  );
}