import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { saveOfferFunding } from "@/lib/server-fns-crown-admin";
import { formatCochons } from "@/lib/crowns";
import { HanlanText } from "@/components/HanlanTerm";

const MODELS = {
  professionnel: "Professionnel",
  hanlan: "Plateforme (budget validé)",
  partage: "Financement partagé",
  sponsor: "Sponsor",
};

const xof = (value) => new Intl.NumberFormat("fr-FR").format(Number(value) || 0);

/** Financement de chaque offre. HANLAN n'engage rien sans cette action explicite. */
export function CrownFunding({ offers, onSaved }) {
  const save = useServerFn(saveOfferFunding);
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const draftOf = (offer) =>
    drafts[offer.id] || {
      funding_model: offer.funding_model,
      funding_share_percent: offer.funding_share_percent,
      sponsor_name: offer.sponsor_name,
      unit_cost_xof: offer.unit_cost_xof,
    };

  const update = (offer, patch) =>
    setDrafts((current) => ({ ...current, [offer.id]: { ...draftOf(offer), ...patch } }));

  const submit = async (offer) => {
    const draft = draftOf(offer);
    setBusy(offer.id);
    setError("");
    try {
      await save({
        data: {
          offer_id: offer.id,
          funding_model: draft.funding_model,
          funding_share_percent: Number(draft.funding_share_percent) || 0,
          sponsor_name: draft.sponsor_name || "",
          unit_cost_xof: Number(draft.unit_cost_xof) || 0,
        },
      });
      toast.success("Financement enregistré.");
      await onSaved?.();
    } catch (caught) {
      setError(caught?.message || "Enregistrement impossible.");
    } finally {
      setBusy("");
    }
  };

  return (
    <section aria-labelledby="crown-financement" className="text-start">
      <h3 id="crown-financement" className="font-titre text-[1rem]">
        Financement des récompenses
      </h3>
      <p className="aide">
        <HanlanText>
          Par défaut, chaque récompense est financée par le professionnel. HANLAN ne prend rien en
          charge sans une validation explicite ci-dessous. Les cochons ne sont jamais convertis en
          argent.
        </HanlanText>
      </p>

      {error ? (
        <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--erreur)]" role="alert">
          {error}
        </p>
      ) : null}

      {offers.length ? (
        <ul className="mt-[var(--s2)] space-y-[var(--s3)]">
          {offers.map((offer) => {
            const draft = draftOf(offer);
            return (
              <li key={offer.id} className="card p-[var(--s3)]">
                <p className="font-bold">
                  {offer.product_name} · {offer.vendor_name}
                </p>
                <p className="text-[0.82rem] text-[var(--gris)]">
                  {offer.quantity_claimed}/{offer.quantity_total} distribués · engagé{" "}
                  {xof(offer.engaged_xof)} FCFA · distribué {xof(offer.distributed_xof)} FCFA ·
                  restant {xof(offer.remaining_xof)} FCFA
                </p>

                <div className="mt-[var(--s2)] grid gap-[var(--s2)] sm:grid-cols-2">
                  <label className="text-[0.85rem]">
                    Financeur
                    <select
                      className="field mt-[2px]"
                      value={draft.funding_model}
                      onChange={(event) =>
                        update(offer, { funding_model: event.target.value })
                      }
                    >
                      {Object.entries(MODELS).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-[0.85rem]">
                    Coût estimé d'une unité (FCFA)
                    <input
                      type="number"
                      min="0"
                      max="100000"
                      className="field mt-[2px]"
                      value={draft.unit_cost_xof}
                      onChange={(event) =>
                        update(offer, { unit_cost_xof: event.target.value })
                      }
                    />
                  </label>

                  {draft.funding_model === "partage" ? (
                    <label className="text-[0.85rem]">
                      Part de la plateforme (%)
                      <input
                        type="number"
                        min="0"
                        max="100"
                        className="field mt-[2px]"
                        value={draft.funding_share_percent}
                        onChange={(event) =>
                          update(offer, { funding_share_percent: event.target.value })
                        }
                      />
                    </label>
                  ) : null}

                  {draft.funding_model === "sponsor" ? (
                    <label className="text-[0.85rem]">
                      Sponsor
                      <input
                        type="text"
                        maxLength={80}
                        className="field mt-[2px]"
                        value={draft.sponsor_name}
                        onChange={(event) => update(offer, { sponsor_name: event.target.value })}
                      />
                    </label>
                  ) : null}
                </div>

                <button
                  type="button"
                  className="btn btn-outline mt-[var(--s2)] w-full text-[0.85rem]"
                  disabled={busy === offer.id}
                  onClick={() => submit(offer)}
                >
                  Enregistrer le financement · {formatCochons(offer.quantity_total)} unités
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
          Aucune offre enregistrée pour le moment.
        </p>
      )}
    </section>
  );
}
