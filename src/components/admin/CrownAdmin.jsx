import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { getCrownAdmin, saveCrownSettings } from "@/lib/server-fns-crown-admin";
import { formatCochons } from "@/lib/crowns";
import { CrownFunding } from "@/components/admin/CrownFunding";
import { CrownAdminParticipants } from "@/components/admin/CrownAdminParticipants";
import { CrownAdminClients } from "@/components/admin/CrownAdminClients";
import { CrownAdminAudit } from "@/components/admin/CrownAdminAudit";

const dateOf = (value) =>
  value ? new Date(value).toLocaleDateString("fr-FR", { timeZone: "Africa/Porto-Novo" }) : "";

/** Administration du programme : paramètres, participants, clients, budgets, audit. */
export function CrownAdmin() {
  const load = useServerFn(getCrownAdmin);
  const save = useServerFn(saveCrownSettings);
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Ce panneau est loin dans la page : il ne lit la base qu'une fois approché,
  // pour ne pas épuiser la limite d'appels de l'administration.
  const sectionRef = useRef(null);
  const [near, setNear] = useState(false);

  const refresh = useCallback(async () => {
    const result = await load();
    setData(result);
    setForm({
      is_active: result.settings.is_active !== false,
      validity_months: result.settings.validity_months,
      expiry_enabled: result.settings.expiry_enabled === true,
      extend_on_order: result.settings.extend_on_order === true,
      per_xof: result.settings.per_xof,
      cap: result.settings.cap,
      cost_boisson: result.settings.cost_boisson,
      cost_akassa: result.settings.cost_akassa,
      cost_piron: result.settings.cost_piron,
      reason: "",
    });
  }, [load]);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || near) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true);
      },
      { rootMargin: "240px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [near]);

  useEffect(() => {
    if (!near) return;
    refresh().catch((caught) => setError(caught?.message || "Chargement impossible."));
  }, [refresh, near]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (form.reason.trim().length < 3) {
      setError("Indiquez le motif de la modification (il est journalisé).");
      return;
    }
    setBusy(true);
    try {
      await save({
        data: {
          is_active: form.is_active,
          validity_months: Number(form.validity_months),
          expiry_enabled: form.expiry_enabled,
          extend_on_order: form.extend_on_order,
          per_xof: Number(form.per_xof),
          cap: Number(form.cap),
          cost_boisson: Number(form.cost_boisson),
          cost_akassa: Number(form.cost_akassa),
          cost_piron: Number(form.cost_piron),
          reason: form.reason.trim(),
        },
      });
      toast.success("Paramètres enregistrés et journalisés.");
      await refresh();
    } catch (caught) {
      setError(caught?.message || "Enregistrement impossible.");
    } finally {
      setBusy(false);
    }
  };

  if (!data || !form) {
    return (
      <section ref={sectionRef} aria-labelledby="crown-admin-titre" className="text-center">
        <h2 id="crown-admin-titre" className="font-titre text-[1.3rem]">
          Roi cochon
        </h2>
        <p className="mt-[var(--s3)] text-[var(--gris)]">
          {error || "Chargement du programme…"}
        </p>
      </section>
    );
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
        Roi cochon
      </h2>
      <p className="justifie mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
        Paramètres centraux, participants, portefeuilles, budgets et journal d'audit. Toute
        modification exige un motif et laisse une trace.
      </p>

      <form
        onSubmit={submit}
        className="mt-[var(--s4)] grid gap-[var(--s3)] text-start sm:grid-cols-2"
      >
        <label className="flex min-h-[var(--cible-min)] items-center gap-[var(--s2)] sm:col-span-2">
          <input
            type="checkbox"
            className="h-[20px] w-[20px]"
            checked={form.is_active}
            onChange={(event) =>
              setForm((current) => ({ ...current, is_active: event.target.checked }))
            }
          />
          Programme actif (cumul et réclamations ouverts)
        </label>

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

        <label className="text-[0.85rem] sm:col-span-2">
          Motif de la modification (obligatoire)
          <input
            type="text"
            className="field mt-[2px]"
            maxLength={300}
            value={form.reason}
            onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))}
          />
        </label>

        {error ? (
          <p className="text-[0.85rem] text-[var(--erreur)] sm:col-span-2" role="alert">
            {error}
          </p>
        ) : null}

        <button type="submit" className="btn btn-primary sm:col-span-2" disabled={busy}>
          Enregistrer les paramètres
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

      <div className="mt-[var(--s5)] space-y-[var(--s5)]">
        <CrownAdminParticipants participants={data.participants || []} onChanged={refresh} />
        <CrownAdminClients clients={data.clients || []} onChanged={refresh} />
        <CrownFunding offers={data.offers || []} onSaved={refresh} />
        <CrownAdminAudit
          audit={data.audit || []}
          history={data.history || []}
          pendingClaims={data.pendingClaims}
          dateLabel={data.date_label}
        />
      </div>
    </section>
  );
}