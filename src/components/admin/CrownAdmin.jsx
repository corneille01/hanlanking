import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { getCrownAdmin, saveCrownSettings } from "@/lib/server-fns-crown-admin";
import { CROWN_KIND, formatCochons } from "@/lib/crowns";
import { CrownFunding } from "@/components/admin/CrownFunding";

const dateOf = (value) =>
  value
    ? new Date(value).toLocaleDateString("fr-FR", { timeZone: "Africa/Porto-Novo" })
    : "";

/** Administration du programme : durée, expiration, coûts et traçabilité. */
export function CrownAdmin() {
  const load = useServerFn(getCrownAdmin);
  const save = useServerFn(saveCrownSettings);
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const result = await load();
    setData(result);
    setForm({
      validity_months: result.settings.validity_months,
      expiry_enabled: result.settings.expiry_enabled === true,
      extend_on_order: result.settings.extend_on_order === true,
      per_xof: result.settings.per_xof,
      cap: result.settings.cap,
      cost_boisson: result.settings.cost_boisson,
      cost_akassa: result.settings.cost_akassa,
      cost_piron: result.settings.cost_piron,
    });
  }, [load]);

  useEffect(() => {
    refresh().catch((caught) => setError(caught?.message || "Chargement impossible."));
  }, [refresh]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await save({
        data: {
          validity_months: Number(form.validity_months),
          expiry_enabled: form.expiry_enabled,
          extend_on_order: form.extend_on_order,
          per_xof: Number(form.per_xof),
          cap: Number(form.cap),
          cost_boisson: Number(form.cost_boisson),
          cost_akassa: Number(form.cost_akassa),
          cost_piron: Number(form.cost_piron),
        },
      });
      toast.success("Réglages du programme enregistrés.");
      await refresh();
    } catch (caught) {
      setError(caught?.message || "Enregistrement impossible.");
    } finally {
      setBusy(false);
    }
  };

  if (!data || !form) {
    return <p className="mt-[var(--s3)] text-[var(--gris)]">Chargement du programme…</p>;
  }

  const field = (key, label, min = 1, max = 100000) => (
    <div>
      <label className="label" htmlFor={`crown-${key}`}>
        {label}
      </label>
      <input
        id={`crown-${key}`}
        type="number"
        min={min}
        max={max}
        className="field"
        value={form[key]}
        onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))}
      />
    </div>
  );

  return (
    <section aria-labelledby="crown-admin-titre" className="text-center">
      <h2 id="crown-admin-titre" className="font-titre text-[1.3rem]">
        Les Cochons Couronnés
      </h2>
      <p className="justifie mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
        Durée de validité, expiration, barème et coûts des trois récompenses. Les modifications
        s'appliquent immédiatement, sans recalcul rétroactif des points déjà acquis.
      </p>

      <form onSubmit={submit} className="mt-[var(--s4)] grid gap-[var(--s3)] text-start sm:grid-cols-2">
        {field("validity_months", "Durée de validité (mois)", 1, 60)}
        {field("per_xof", "FCFA par cochon", 100, 100000)}
        {field("cap", "Plafond du portefeuille", 10, 100000)}
        {field("cost_boisson", "Coût boisson locale", 1, 1000)}
        {field("cost_akassa", "Coût portion d'akassa", 1, 1000)}
        {field("cost_piron", "Coût boule de piron", 1, 1000)}

        <label className="flex min-h-[var(--cible-min)] items-center gap-[var(--s2)]">
          <input
            type="checkbox"
            className="h-[20px] w-[20px]"
            checked={form.expiry_enabled}
            onChange={(event) =>
              setForm((current) => ({ ...current, expiry_enabled: event.target.checked }))
            }
          />
          Expiration des points active
        </label>
        <label className="flex min-h-[var(--cible-min)] items-center gap-[var(--s2)]">
          <input
            type="checkbox"
            className="h-[20px] w-[20px]"
            checked={form.extend_on_order}
            onChange={(event) =>
              setForm((current) => ({ ...current, extend_on_order: event.target.checked }))
            }
          />
          Prolonger la validité à chaque commande
        </label>

        {error ? (
          <p className="text-[0.85rem] text-[var(--erreur)] sm:col-span-2" role="alert">
            {error}
          </p>
        ) : null}

        <button type="submit" className="btn btn-primary sm:col-span-2" disabled={busy}>
          Enregistrer les réglages
        </button>
      </form>

      <div className="mt-[var(--s5)] grid gap-[var(--s4)] text-start lg:grid-cols-2">
        <div>
          <h3 className="font-titre text-[1rem]">
            Points qui expirent sous 30 jours ({data.expiring.length})
          </h3>
          {data.expiring.length ? (
            <ul className="mt-[var(--s2)] divide-y divide-[var(--filet)] border-y border-[var(--filet)] text-[0.9rem]">
              {data.expiring.map((lot) => (
                <li key={lot.id} className="flex justify-between gap-[var(--s2)] py-[var(--s2)]">
                  <span className="min-w-0 break-words">
                    {lot.user} · {dateOf(lot.expires_at)}
                  </span>
                  <span className="whitespace-nowrap font-bold">
                    {formatCochons(lot.remaining)} · {lot.days_left} j
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">Aucun point concerné.</p>
          )}
        </div>

        <div>
          <h3 className="font-titre text-[1rem]">Points expirés ({data.expired.length})</h3>
          {data.expired.length ? (
            <ul className="mt-[var(--s2)] divide-y divide-[var(--filet)] border-y border-[var(--filet)] text-[0.9rem]">
              {data.expired.map((lot) => (
                <li key={lot.id} className="flex justify-between gap-[var(--s2)] py-[var(--s2)]">
                  <span className="min-w-0 break-words">
                    {lot.user} · {dateOf(lot.expires_at)}
                  </span>
                  <span className="whitespace-nowrap font-bold">{formatCochons(lot.remaining)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">Aucun point expiré.</p>
          )}
        </div>
      </div>

      <div className="mt-[var(--s5)]">
        <CrownFunding offers={data.offers || []} onSaved={refresh} />
      </div>

      <div className="mt-[var(--s5)] text-start">
        <h3 className="font-titre text-[1rem]">Historique des mouvements</h3>
        <p className="aide">
          {data.pendingClaims} récompense(s) en attente de retrait · aujourd'hui {data.date_label}
        </p>
        <ul className="mt-[var(--s2)] divide-y divide-[var(--filet)] border-y border-[var(--filet)] text-[0.9rem]">
          {data.history.map((entry) => {
            const kind = CROWN_KIND[entry.kind] || CROWN_KIND.acquisition;
            return (
              <li key={entry.id} className="flex items-start justify-between gap-[var(--s2)] py-[var(--s2)]">
                <div className="min-w-0">
                  <p className="break-words font-semibold">{entry.reason || kind.label}</p>
                  <p className="text-[0.8rem] text-[var(--gris)]">
                    {entry.user} · {kind.label} · {dateOf(entry.created_date)}
                  </p>
                </div>
                <span
                  className="whitespace-nowrap font-bold"
                  style={{
                    color: Number(entry.points) >= 0 ? "var(--piment)" : "var(--erreur)",
                  }}
                >
                  {Number(entry.points) >= 0 ? "+" : ""}
                  {formatCochons(entry.points)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}