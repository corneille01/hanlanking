import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Image } from "@/components/ui/image";
import { CROWN_ART } from "@/lib/crown-assets";
import { CROWN_CATEGORIES, formatCochons } from "@/lib/crowns";
import { formatXof } from "@/lib/format";
import {
  deleteVendorCrownOffer,
  getVendorCrownSpace,
  saveVendorCrownOffer,
  setCrownClaimStatus,
  setVendorCrownOfferActive,
  setVendorCrownParticipation,
} from "@/lib/server-fns-crowns";

const emptyForm = { product_id: "", quantity_total: 10 };

/** Participation volontaire et récompenses choisies dans le catalogue réel. */
export function ProCrowns() {
  const load = useServerFn(getVendorCrownSpace);
  const participate = useServerFn(setVendorCrownParticipation);
  const save = useServerFn(saveVendorCrownOffer);
  const toggleActive = useServerFn(setVendorCrownOfferActive);
  const remove = useServerFn(deleteVendorCrownOffer);
  const markDone = useServerFn(setCrownClaimStatus);

  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [forms, setForms] = useState({
    boisson: emptyForm,
    akassa: emptyForm,
    piron: emptyForm,
  });
  const [quantities, setQuantities] = useState({});

  const refresh = useCallback(async () => {
    const result = await load();
    setData(result);
  }, [load]);

  useEffect(() => {
    refresh().catch((caught) => setError(caught?.message || "Chargement impossible."));
  }, [refresh]);

  const run = async (key, action, message) => {
    setBusy(key);
    setError("");
    try {
      await action();
      toast.success(message);
      await refresh();
    } catch (caught) {
      setError(caught?.message || "L'action n'a pas pu être enregistrée.");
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

  const { vendor, categories, offers, claims, costs } = data;
  const pending = claims.filter((claim) => claim.status === "a_recuperer");

  const addOffer = (category) => {
    const form = forms[category];
    if (!form.product_id) {
      setError("Choisissez un produit de votre catalogue.");
      return;
    }
    run(
      `add-${category}`,
      () =>
        save({
          data: { product_id: form.product_id, quantity_total: Number(form.quantity_total) },
        }),
      "Récompense enregistrée.",
    ).then(() => setForms((current) => ({ ...current, [category]: emptyForm })));
  };

  return (
    <div className="space-y-[var(--s5)] text-center">
      <Image
        src={CROWN_ART.badge}
        alt="Badge des professionnels partenaires du programme"
        fittingType="fit"
        className="mx-auto h-[72px] w-[72px] object-contain"
      />

      <section className="card p-[var(--s4)] text-start">
        <h3 className="font-titre text-[1.1rem] text-center">Participation volontaire</h3>
        <p className="justifie mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
          Le programme est facultatif. Vous pouvez faire gagner des cochons, accepter les
          récompenses, les deux, ou aucun des deux : votre boutique fonctionne normalement dans tous
          les cas.
        </p>

        <label className="mt-[var(--s3)] flex min-h-[var(--cible-min)] items-start gap-[var(--s2)]">
          <input
            type="checkbox"
            className="mt-[4px] h-[20px] w-[20px]"
            checked={vendor.crown_earn}
            disabled={busy === "earn"}
            onChange={() =>
              run(
                "earn",
                () =>
                  participate({
                    data: { earn: !vendor.crown_earn, redeem: vendor.crown_redeem },
                  }),
                vendor.crown_earn ? "Cumul désactivé." : "Cumul activé.",
              )
            }
          />
          <span>
            <strong>Option A — Faire gagner des cochons.</strong>
            <span className="block text-[0.85rem] text-[var(--gris)]">
              Les achats chez vous alimentent le portefeuille du client. Votre fiche affiche le badge
              et apparaît dans le filtre du programme.
            </span>
          </span>
        </label>

        <label className="mt-[var(--s2)] flex min-h-[var(--cible-min)] items-start gap-[var(--s2)]">
          <input
            type="checkbox"
            className="mt-[4px] h-[20px] w-[20px]"
            checked={vendor.crown_redeem}
            disabled={busy === "redeem"}
            onChange={() =>
              run(
                "redeem",
                () =>
                  participate({
                    data: { earn: vendor.crown_earn, redeem: !vendor.crown_redeem },
                  }),
                vendor.crown_redeem ? "Récompenses désactivées." : "Récompenses activées.",
              )
            }
          />
          <span>
            <strong>Option B — Accepter les récompenses.</strong>
            <span className="block text-[0.85rem] text-[var(--gris)]">
              Vous remettez les récompenses que vous choisissez ci-dessous, dans la limite du quota
              que vous réservez. Indépendant de l'option A.
            </span>
          </span>
        </label>

        {error ? (
          <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--erreur)]" role="alert">
            {error}
          </p>
        ) : null}
      </section>

      <section className="card p-[var(--s4)] text-start">
        <h3 className="font-titre text-[1rem] text-center">Mes chiffres</h3>
        <dl className="mt-[var(--s2)] grid gap-[var(--s2)] text-[0.9rem] sm:grid-cols-2">
          <div>
            <dt className="text-[var(--gris)]">Commandes ayant généré des points</dt>
            <dd className="font-bold">{data.stats.orders_with_points}</dd>
          </div>
          <div>
            <dt className="text-[var(--gris)]">Achats éligibles</dt>
            <dd className="font-bold">{formatXof(data.stats.eligible_xof)}</dd>
          </div>
          <div>
            <dt className="text-[var(--gris)]">Cochons générés par mes ventes</dt>
            <dd className="font-bold">{formatCochons(data.stats.points_generated)}</dd>
          </div>
          <div>
            <dt className="text-[var(--gris)]">Récompenses remises</dt>
            <dd className="font-bold">{data.stats.units_distributed}</dd>
          </div>
          <div>
            <dt className="text-[var(--gris)]">Réclamations en cours</dt>
            <dd className="font-bold">{data.stats.pending_claims}</dd>
          </div>
          <div>
            <dt className="text-[var(--gris)]">Offres en ligne</dt>
            <dd className="font-bold">{offers.filter((offer) => offer.is_active).length}</dd>
          </div>
        </dl>
      </section>

      {vendor.crown_redeem ? (
        <section className="space-y-[var(--s4)]">
          <h3 className="font-titre text-[1.1rem]">Mes produits offerts</h3>
          <p className="justifie text-[0.85rem] text-[var(--gris)]">
            Les listes viennent de votre carte HANLAN. Le quota est réservé au programme : votre
            stock commercial n'est pas modifié.
          </p>

          {Object.entries(CROWN_CATEGORIES).map(([key, category]) => {
            const products = categories[key] || [];
            const form = forms[key];
            const list = offers.filter((offer) => offer.category === key);
            return (
              <div key={key} className="card p-[var(--s3)] text-start">
                <h4 className="font-titre text-[1rem]">
                  <i className={`fa-solid ${category.icon} mr-[var(--s2)]`} aria-hidden="true" />
                  {category.label} · {formatCochons(costs[key])} cochons
                </h4>

                {products.length ? (
                  <div className="mt-[var(--s2)] flex flex-col gap-[var(--s2)] sm:flex-row">
                    <select
                      className="field flex-1"
                      aria-label={`Produit à offrir en ${category.short}`}
                      value={form.product_id}
                      onChange={(event) =>
                        setForms((current) => ({
                          ...current,
                          [key]: { ...current[key], product_id: event.target.value },
                        }))
                      }
                    >
                      <option value="">Choisir dans mon catalogue</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name}
                          {product.stock_qty >= 0 ? ` · stock ${product.stock_qty}` : ""}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      max="500"
                      className="field sm:w-[120px]"
                      aria-label="Quantité réservée aux récompenses"
                      value={form.quantity_total}
                      onChange={(event) =>
                        setForms((current) => ({
                          ...current,
                          [key]: { ...current[key], quantity_total: event.target.value },
                        }))
                      }
                    />
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={busy === `add-${key}`}
                      onClick={() => addOffer(key)}
                    >
                      Ajouter
                    </button>
                  </div>
                ) : (
                  <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--gris)]">
                    Aucun produit correspondant dans votre catalogue. Ajoutez d'abord ce produit à
                    votre catalogue HANLAN pour pouvoir le proposer comme récompense.
                  </p>
                )}

                {list.length ? (
                  <ul className="mt-[var(--s3)] divide-y divide-[var(--filet)] border-y border-[var(--filet)]">
                    {list.map((offer) => (
                      <li key={offer.id} className="py-[var(--s2)]">
                        <p className="font-bold">{offer.product_name}</p>
                        <p className="text-[0.82rem] text-[var(--gris)]">
                          {offer.quantity_claimed}/{offer.quantity_total} réclamés ·{" "}
                          {offer.is_active ? "en ligne" : "suspendue"}
                        </p>
                        <div className="mt-[var(--s2)] flex flex-wrap items-center gap-[var(--s2)]">
                          <input
                            type="number"
                            min={Math.max(1, Number(offer.quantity_claimed || 0))}
                            max="500"
                            className="field h-[var(--cible-min)] w-[100px]"
                            aria-label={`Quota de ${offer.product_name}`}
                            value={quantities[offer.id] ?? offer.quantity_total}
                            onChange={(event) =>
                              setQuantities((current) => ({
                                ...current,
                                [offer.id]: event.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            className="btn btn-outline text-[0.85rem]"
                            disabled={busy === offer.id}
                            onClick={() =>
                              run(
                                offer.id,
                                () =>
                                  save({
                                    data: {
                                      id: offer.id,
                                      product_id: offer.product_id,
                                      quantity_total: Number(
                                        quantities[offer.id] ?? offer.quantity_total,
                                      ),
                                    },
                                  }),
                                "Quota mis à jour.",
                              )
                            }
                          >
                            Mettre à jour
                          </button>
                          <button
                            type="button"
                            className="btn btn-quiet text-[0.85rem]"
                            disabled={busy === `${offer.id}-active`}
                            onClick={() =>
                              run(
                                `${offer.id}-active`,
                                () =>
                                  toggleActive({
                                    data: { offer_id: offer.id, is_active: !offer.is_active },
                                  }),
                                offer.is_active ? "Offre suspendue." : "Offre réactivée.",
                              )
                            }
                          >
                            {offer.is_active ? "Suspendre" : "Réactiver"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger text-[0.85rem]"
                            disabled={busy === `${offer.id}-delete`}
                            onClick={() =>
                              run(
                                `${offer.id}-delete`,
                                () => remove({ data: { offer_id: offer.id } }),
                                "Récompense retirée.",
                              )
                            }
                          >
                            Supprimer
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </section>
      ) : null}

      <section>
        <h3 className="font-titre text-[1.1rem]">Codes à honorer</h3>
        {pending.length ? (
          <ul className="mt-[var(--s3)] space-y-[var(--s2)]">
            {pending.map((claim) => (
              <li key={claim.id} className="card p-[var(--s3)]">
                <p className="font-bold">
                  {claim.quantity || 1} × {claim.product_name}
                </p>
                <p className="text-[0.85rem] text-[var(--gris)]">Code {claim.code}</p>
                <button
                  type="button"
                  className="btn btn-primary mt-[var(--s2)] w-full text-[0.85rem]"
                  disabled={busy === claim.id}
                  onClick={() =>
                    run(claim.id, () => markDone({ data: { claim_id: claim.id } }), "Récompense remise.")
                  }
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