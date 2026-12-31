import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Image } from "@/components/ui/image";
import { CROWN_ART } from "@/lib/crown-assets";
import { CROWN_CATEGORIES, formatCochons } from "@/lib/crowns";
import { formatXof } from "@/lib/format";
import { getCrownPublicInfo } from "@/lib/server-fns-crown-info";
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
export function ProCrowns({ vendorId }) {
  const load = useServerFn(getVendorCrownSpace);
  const participate = useServerFn(setVendorCrownParticipation);
  const save = useServerFn(saveVendorCrownOffer);
  const toggleActive = useServerFn(setVendorCrownOfferActive);
  const remove = useServerFn(deleteVendorCrownOffer);
  const markDone = useServerFn(setCrownClaimStatus);
  const loadRules = useServerFn(getCrownPublicInfo);

  const [data, setData] = useState(null);
  const [rules, setRules] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [forms, setForms] = useState({
    boisson: emptyForm,
    akassa: emptyForm,
    piron: emptyForm,
  });
  const [quantities, setQuantities] = useState({});

  const refresh = useCallback(async () => {
    const result = await load({ data: { vendor_id: vendorId } });
    setData(result);
  }, [load, vendorId]);

  useEffect(() => {
    refresh().catch((caught) => setError(caught?.message || "Chargement impossible."));
  }, [refresh]);

  // Mêmes paramètres que le calcul des couronnes : aucun taux inventé ici.
  useEffect(() => {
    loadRules()
      .then(setRules)
      .catch(() => setRules(null));
  }, [loadRules]);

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
  // Participer, c'est faire gagner des couronnes ET honorer des récompenses :
  // les deux options ne peuvent plus être activées séparément.
  const joined = Boolean(vendor.crown_earn && vendor.crown_redeem);
  const hasReward = offers.some((offer) => offer.is_active);

  const toggleJoin = () => {
    if (!joined && !hasReward) {
      setError("Ajoutez au moins une récompense active avant de rejoindre le programme.");
      return;
    }
    run(
      "join",
      () => participate({ data: { earn: !joined, redeem: !joined, vendor_id: vendorId } }),
      joined ? "Vous avez quitté le programme." : "Participation enregistrée.",
    );
  };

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
          data: {
            vendor_id: vendorId,
            product_id: form.product_id,
            quantity_total: Number(form.quantity_total),
          },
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
        <h3 className="font-titre text-[1.1rem] text-center">Participer au programme Roi cochon</h3>
        <p className="justifie mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
          La participation est volontaire, mais elle est complète : en rejoignant le programme, vous
          faites gagner des cochons à vos clients <strong className="text-[var(--charbon)]">et</strong>{" "}
          vous vous engagez à honorer au moins une récompense de votre carte. Une participation sans
          récompense n'est pas possible.
        </p>

        <dl className="mt-[var(--s3)] space-y-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
          <div>
            <dt className="font-bold text-[var(--charbon)]">Ce que gagne le client</dt>
            <dd className="justifie">
              {rules
                ? `${formatXof(rules.perXof)} d'achats payés = 1 cochon`
                : "1 cochon par palier d'achats payés"}
              , chez vous comme chez tous les partenaires : le portefeuille est commun à la
              plateforme.
            </dd>
          </div>
          <div>
            <dt className="font-bold text-[var(--charbon)]">Ce que vous offrez</dt>
            <dd className="justifie">
              Les produits de votre carte que vous choisissez ci-dessous, dans la limite du quota que
              vous réservez. Votre stock commercial n'est pas modifié.
            </dd>
          </div>
          <div>
            <dt className="font-bold text-[var(--charbon)]">Ce que vous recevez</dt>
            <dd className="justifie">
              Le badge partenaire, votre présence dans le filtre Roi cochon et des clients qui
              reviennent. Aucune commission n'est prélevée sur les récompenses.
            </dd>
          </div>
        </dl>

        <div className="mt-[var(--s3)] border border-[var(--gari)] p-[var(--s3)] text-[0.88rem] text-[var(--gris)]">
          <p className="font-bold text-[var(--charbon)]">Exemple chiffré</p>
          {rules ? (
            <p className="justifie mt-[var(--s1)]">
              Un client dépense {formatXof(rules.perXof * 10)} chez vous : il gagne 10 cochons. Avec{" "}
              {formatXof(rules.perXof * costs.akassa)} d'achats cumulés chez les partenaires, il
              réclame une portion d'akassa ({formatCochons(costs.akassa)} cochons) : vous lui
              remettez ce produit de votre carte contre son code, et vous le notez comme remis.
            </p>
          ) : (
            <p className="mt-[var(--s1)]">Chargement des paramètres du programme…</p>
          )}
        </div>

        <label className="mt-[var(--s3)] flex min-h-[var(--cible-min)] items-start gap-[var(--s2)]">
          <input
            type="checkbox"
            className="mt-[4px] h-[20px] w-[20px]"
            checked={joined}
            disabled={busy === "join"}
            onChange={toggleJoin}
          />
          <span>
            <strong>Je participe au programme Roi cochon</strong>
            <span className="block text-[0.85rem] text-[var(--gris)]">
              Je fais gagner des cochons et j'honore les récompenses actives de ma carte.
            </span>
          </span>
        </label>

        {hasReward ? null : (
          <p className="mt-[var(--s2)] border border-[var(--erreur)] p-[var(--s2)] text-[0.85rem] text-[var(--erreur)]">
            Ajoutez d'abord au moins une récompense active ci-dessous : sans récompense, la
            participation est impossible.
          </p>
        )}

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

      {/* Toujours accessible : le professionnel prépare ses récompenses avant
          de rejoindre le programme, puisque la participation les exige. */}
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
                  {category.label} = {formatCochons(costs[key])} cochons
                  {rules
                    ? ` (cumul de ${formatXof(rules.perXof * costs[key])} d'achats par le client)`
                    : ""}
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
                          {product.stock_qty >= 0 ? ` (stock : ${product.stock_qty})` : ""}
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
                    Aucun produit correspondant sur votre carte. Dans l'onglet « Ma carte », ajoutez
                    {key === "boisson" ? " une boisson" : ` un article dont le nom contient « ${key} »`}{" "}
                    : il apparaîtra ici.
                  </p>
                )}

                {list.length ? (
                  <ul className="mt-[var(--s3)] divide-y divide-[var(--filet)] border-y border-[var(--filet)]">
                    {list.map((offer) => (
                      <li key={offer.id} className="py-[var(--s2)]">
                        <p className="font-bold">{offer.product_name}</p>
                        <p className="text-[0.82rem] text-[var(--gris)]">
                          {offer.quantity_claimed}/{offer.quantity_total} réclamés,{" "}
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
                                      vendor_id: vendorId,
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
                                    data: {
                                      offer_id: offer.id,
                                      is_active: !offer.is_active,
                                      vendor_id: vendorId,
                                    },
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
                                () => remove({ data: { offer_id: offer.id, vendor_id: vendorId } }),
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
                    run(claim.id, () => markDone({ data: { claim_id: claim.id, vendor_id: vendorId } }), "Récompense remise.")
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