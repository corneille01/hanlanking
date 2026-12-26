import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  deleteVendorCrownOffer,
  getVendorCrownOffers,
  saveVendorCrownOffer,
  setCrownClaimStatus,
} from "@/lib/server-fns-crowns";
import { CROWN_CATEGORIES, CROWN_COSTS } from "@/lib/crowns";
import { CROWN_ART } from "@/lib/crown-assets";
import { Image } from "@/components/ui/image";

const guessCategory = (product) => {
  const name = (product?.name || "").toLowerCase();
  if (name.includes("akassa")) return "akassa";
  if (name.includes("piron")) return "piron";
  return product?.menu_part === "boisson" ? "boisson" : "akassa";
};

/** Espace professionnel du programme : produits offerts et quantités réservées. */
export function ProCrowns() {
  const load = useServerFn(getVendorCrownOffers);
  const save = useServerFn(saveVendorCrownOffer);
  const remove = useServerFn(deleteVendorCrownOffer);
  const markDone = useServerFn(setCrownClaimStatus);

  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [form, setForm] = useState({ product_id: "", category: "boisson", quantity_total: 10 });

  const refresh = useCallback(async () => {
    const result = await load();
    setData(result);
  }, [load]);

  useEffect(() => {
    refresh().catch((caught) => setError(caught?.message || "Chargement impossible."));
  }, [refresh]);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.product_id) {
      setError("Choisissez un produit de votre carte.");
      return;
    }
    setError("");
    setBusy("save");
    try {
      await save({
        data: {
          product_id: form.product_id,
          category: form.category,
          quantity_total: Number(form.quantity_total),
        },
      });
      toast.success("Récompense enregistrée.");
      setForm((current) => ({ ...current, product_id: "", quantity_total: 10 }));
      await refresh();
    } catch (caught) {
      setError(caught?.message || "Enregistrement impossible.");
    } finally {
      setBusy("");
    }
  };

  const removeOffer = async (offer) => {
    setBusy(offer.id);
    try {
      await remove({ data: { offer_id: offer.id } });
      toast.success("Récompense retirée.");
      await refresh();
    } catch (caught) {
      toast.error(caught?.message || "Retrait impossible.");
    } finally {
      setBusy("");
    }
  };

  const confirmClaim = async (claim) => {
    setBusy(claim.id);
    try {
      await markDone({ data: { claim_id: claim.id, status: "remise" } });
      toast.success("Récompense remise.");
      await refresh();
    } catch (caught) {
      toast.error(caught?.message || "Mise à jour impossible.");
    } finally {
      setBusy("");
    }
  };

  if (!data) {
    return <p className="mt-[var(--s3)] text-[var(--gris)]">Chargement du programme…</p>;
  }
  if (!data.vendor) {
    return (
      <p className="mt-[var(--s3)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
        Créez votre fiche professionnelle pour participer au programme.
      </p>
    );
  }

  const pending = data.claims.filter((claim) => claim.status === "a_recuperer");

  return (
    <div className="space-y-[var(--s5)] text-center">
      <Image
        src={CROWN_ART.badge}
        alt="Badge des professionnels partenaires du programme"
        fittingType="fit"
        className="mx-auto h-[72px] w-[72px] object-contain"
      />

      <section className="card p-[var(--s4)]">
        <h3 className="font-titre text-[1.1rem]">Proposer une récompense</h3>
        <p className="justifie mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
          Choisissez un produit de votre carte et la quantité que vous réservez au programme. Le
          coût en cochons est fixé par la plateforme : {CROWN_COSTS.boisson} pour une boisson
          locale, {CROWN_COSTS.akassa} pour une portion d'akassa, {CROWN_COSTS.piron} pour une boule
          de piron.
        </p>

        <form onSubmit={submit} className="mt-[var(--s4)] flex flex-col gap-[var(--s3)] text-start">
          <div>
            <label className="label" htmlFor="crown-produit">
              Produit offert
            </label>
            <select
              id="crown-produit"
              className="field"
              value={form.product_id}
              onChange={(event) => {
                const product = data.products.find((item) => item.id === event.target.value);
                setForm((current) => ({
                  ...current,
                  product_id: event.target.value,
                  category: product ? guessCategory(product) : current.category,
                }));
              }}
            >
              <option value="">Choisir dans ma carte</option>
              {data.products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
            {data.products.length ? null : (
              <p className="aide mt-[var(--s1)]">
                Ajoutez d'abord une boisson ou un accompagnement dans « Ma carte ».
              </p>
            )}
          </div>

          <div>
            <label className="label" htmlFor="crown-categorie">
              Catégorie
            </label>
            <select
              id="crown-categorie"
              className="field"
              value={form.category}
              onChange={(event) =>
                setForm((current) => ({ ...current, category: event.target.value }))
              }
            >
              {Object.entries(CROWN_CATEGORIES).map(([key, value]) => (
                <option key={key} value={key}>
                  {value.label} · {CROWN_COSTS[key]} cochons
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="crown-quantite">
              Quantité réservée
            </label>
            <input
              id="crown-quantite"
              type="number"
              min="1"
              max="500"
              className="field"
              value={form.quantity_total}
              onChange={(event) =>
                setForm((current) => ({ ...current, quantity_total: event.target.value }))
              }
            />
          </div>

          {error ? (
            <p className="text-[0.85rem] text-[var(--erreur)]" role="alert">
              {error}
            </p>
          ) : null}

          <button type="submit" className="btn btn-primary w-full" disabled={busy === "save"}>
            Enregistrer la récompense
          </button>
        </form>
      </section>

      <section>
        <h3 className="font-titre text-[1.1rem]">Mes récompenses</h3>
        {data.offers.length ? (
          <ul className="mt-[var(--s3)] space-y-[var(--s2)]">
            {data.offers.map((offer) => {
              const category = CROWN_CATEGORIES[offer.category] || CROWN_CATEGORIES.boisson;
              const remaining =
                Number(offer.quantity_total || 0) - Number(offer.quantity_claimed || 0);
              return (
                <li key={offer.id} className="card p-[var(--s3)]">
                  <p className="font-bold">{offer.product_name}</p>
                  <p className="text-[0.85rem] text-[var(--gris)]">
                    {category.short} · {offer.cost_points} cochons · {offer.quantity_claimed}/
                    {offer.quantity_total} échangés
                  </p>
                  <p className="text-[0.85rem]">
                    {offer.is_active ? `${remaining} disponible(s)` : "Retirée du programme"}
                  </p>
                  {offer.is_active ? (
                    <button
                      type="button"
                      className="btn btn-danger mt-[var(--s2)] w-full text-[0.85rem]"
                      disabled={busy === offer.id}
                      onClick={() => removeOffer(offer)}
                    >
                      Retirer
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-[var(--s3)] border border-[var(--filet)] p-[var(--s3)] text-[var(--gris)]">
            Aucune récompense proposée pour le moment.
          </p>
        )}
      </section>

      <section>
        <h3 className="font-titre text-[1.1rem]">Codes à honorer</h3>
        {pending.length ? (
          <ul className="mt-[var(--s3)] space-y-[var(--s2)]">
            {pending.map((claim) => (
              <li key={claim.id} className="card p-[var(--s3)]">
                <p className="font-bold">{claim.product_name}</p>
                <p className="text-[0.85rem] text-[var(--gris)]">Code {claim.code}</p>
                <button
                  type="button"
                  className="btn btn-primary mt-[var(--s2)] w-full text-[0.85rem]"
                  disabled={busy === claim.id}
                  onClick={() => confirmClaim(claim)}
                >
                  Marquer remise
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-[var(--s3)] border border-[var(--filet)] p-[var(--s3)] text-[var(--gris)]">
            Aucun code en attente.
          </p>
        )}
      </section>
    </div>
  );
}