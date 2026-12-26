import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Image } from "@/components/ui/image";
import { claimCrownRewards } from "@/lib/server-fns-crowns";
import { CROWN_ART } from "@/lib/crown-assets";
import { CROWN_CATEGORIES, formatCochons } from "@/lib/crowns";

/** Catalogue des trois récompenses et panier de réclamation multiple. */
export function CrownRewards({ offers, balance, costs, expired }) {
  const claim = useServerFn(claimCrownRewards);
  const router = useRouter();
  const [basket, setBasket] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [codes, setCodes] = useState([]);

  const costOf = (offer) => Number(costs?.[offer.category] ?? offer.cost_points ?? 0);
  const lines = Object.entries(basket)
    .filter(([, quantity]) => quantity > 0)
    .map(([offer_id, quantity]) => ({ offer_id, quantity }));
  const total = lines.reduce((sum, line) => {
    const offer = offers.find((candidate) => candidate.id === line.offer_id);
    return sum + (offer ? costOf(offer) * line.quantity : 0);
  }, 0);
  const rest = Math.max(0, balance - total);

  const step = (offer, delta) => {
    const cost = costOf(offer);
    setBasket((current) => {
      const next = (current[offer.id] || 0) + delta;
      if (next < 0) return current;
      if (delta > 0 && total + cost > balance) return current;
      if (next > 10) return current;
      return { ...current, [offer.id]: next };
    });
  };

  const submit = async () => {
    if (!lines.length) return;
    setError("");
    setBusy(true);
    try {
      const key =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${lines.length}-${Date.now()}`;
      const result = await claim({ data: { items: lines, idempotency_key: key } });
      setCodes(result.claims || []);
      setBasket({});
      router.invalidate();
    } catch (caught) {
      setError(caught?.message || "Réclamation impossible.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="crown-recompenses">
      <h2 id="crown-recompenses" className="font-titre text-[1.4rem]">
        Choisissez vos récompenses
      </h2>
      <p className="justifie mesure mx-auto mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
        Trois récompenses seulement, proposées par les professionnels eux-mêmes. Vous choisissez
        librement selon votre solde et pouvez combiner plusieurs récompenses dans une même
        réclamation.
      </p>

      <Image
        src={CROWN_ART.rewards}
        alt="Le Cochon Couronné présentant une boisson locale, une portion d'akassa et des boules de piron"
        fittingType="fit"
        className="mx-auto mt-[var(--s3)] h-[170px] w-full max-w-[300px] object-contain"
      />

      {Object.entries(CROWN_CATEGORIES).map(([key, category]) => {
        const list = offers.filter((offer) => offer.category === key);
        return (
          <div key={key} className="mt-[var(--s5)] text-start">
            <h3 className="font-titre text-[1.15rem]">
              <i className={`fa-solid ${category.icon} mr-[var(--s2)]`} aria-hidden="true" />
              {category.label} · {formatCochons(costs?.[key])} cochons
            </h3>
            {list.length ? (
              <ul className="mt-[var(--s2)] space-y-[var(--s2)]">
                {list.map((offer) => {
                  const quantity = basket[offer.id] || 0;
                  const remaining =
                    Number(offer.quantity_total || 0) - Number(offer.quantity_claimed || 0);
                  return (
                    <li key={offer.id} className="card p-[var(--s3)]">
                      <div className="flex gap-[var(--s3)]">
                        <div className="h-[64px] w-[64px] shrink-0 overflow-hidden border border-[var(--filet)] bg-[var(--cendre-2)]">
                          {offer.image_url ? (
                            <Image
                              src={offer.image_url}
                              alt={offer.image_alt || offer.product_name}
                              fittingType="fill"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-[1.4rem] text-[var(--kpete)]">
                              <i className={`fa-solid ${category.icon}`} aria-hidden="true" />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-bold">{offer.product_name}</p>
                          {offer.product_description ? (
                            <p className="text-[0.82rem] text-[var(--gris)]">
                              {offer.product_description}
                            </p>
                          ) : null}
                          <p className="text-[0.82rem] text-[var(--gris)]">{offer.vendor_name}</p>
                          <p className="text-[0.85rem] font-bold">
                            {formatCochons(costOf(offer))} cochons · {remaining} disponible
                            {remaining > 1 ? "s" : ""}
                          </p>
                        </div>
                      </div>

                      <div className="mt-[var(--s2)] flex items-center justify-center gap-[var(--s2)]">
                        {quantity > 0 ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-outline h-[var(--cible-min)] w-[var(--cible-min)] px-0"
                              onClick={() => step(offer, -1)}
                              aria-label={`Retirer un ${offer.product_name}`}
                            >
                              <i className="fa-solid fa-minus" aria-hidden="true" />
                            </button>
                            <span className="min-w-[24px] text-center font-bold">{quantity}</span>
                          </>
                        ) : null}
                        <button
                          type="button"
                          className="btn btn-primary text-[0.9rem]"
                          onClick={() => step(offer, 1)}
                          disabled={quantity >= remaining || quantity >= 10 || expired}
                        >
                          Réclamer
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-[var(--s2)] border border-[var(--filet)] p-[var(--s3)] text-[0.9rem] text-[var(--gris)]">
                Aucun professionnel ne propose encore cette récompense.
              </p>
            )}
          </div>
        );
      })}

      <div className="card mt-[var(--s5)] p-[var(--s4)]">
        <p className="font-bold">
          {lines.length
            ? `${lines.reduce((sum, line) => sum + line.quantity, 0)} récompense(s) · ${formatCochons(total)} cochons`
            : "Votre réclamation est vide"}
        </p>
        <p className="aide mt-[var(--s1)]">
          Solde : {formatCochons(balance)} · Reste après réclamation : {formatCochons(rest)}
        </p>
        {error ? (
          <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--erreur)]" role="alert">
            {error}
          </p>
        ) : null}
        <button
          type="button"
          className="btn btn-primary mt-[var(--s3)] w-full"
          onClick={submit}
          disabled={busy || !lines.length || expired}
        >
          {expired ? "Cochons expirés" : busy ? "Réclamation…" : "Confirmer ma réclamation"}
        </button>
      </div>

      {codes.length ? (
        <div className="mt-[var(--s4)] border border-[var(--piment)] p-[var(--s3)]">
          <p className="font-bold">Codes à présenter en boutique</p>
          <ul className="mt-[var(--s2)] space-y-[var(--s1)]">
            {codes.map((code, index) => (
              <li key={`${code.code}-${index}`} className="text-[0.9rem]">
                {code.quantity} × {code.product_name} — {code.vendor_name} :{" "}
                <strong className="font-mono">{code.code}</strong>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}