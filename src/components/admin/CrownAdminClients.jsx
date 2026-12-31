import { useState } from "react";
import { AppSelect } from "@/components/forms/AppSelect";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { adjustClientBalance } from "@/lib/server-fns-crown-admin";
import { formatCochons } from "@/lib/crowns";

/** Soldes clients et correction exceptionnelle, motif obligatoire. */
export function CrownAdminClients({ clients, onChanged }) {
  const adjust = useServerFn(adjustClientBalance);
  const [form, setForm] = useState({ user_id: "", points: "", reason: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!form.user_id) {
      setError("Choisissez un client.");
      return;
    }
    if (form.reason.trim().length < 10) {
      setError("Le motif doit être explicite (10 caractères minimum).");
      return;
    }
    setBusy(true);
    try {
      await adjust({
        data: {
          user_id: form.user_id,
          points: Number(form.points),
          reason: form.reason.trim(),
        },
      });
      toast.success("Correction enregistrée et journalisée.");
      setForm({ user_id: "", points: "", reason: "" });
      await onChanged?.();
    } catch (caught) {
      setError(caught?.message || "Correction impossible.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="crown-clients" className="text-start">
      <h3 id="crown-clients" className="font-titre text-[1rem]">
        Portefeuilles clients ({clients.length})
      </h3>

      {clients.length ? (
        <ul className="mt-[var(--s2)] max-h-[280px] divide-y divide-[var(--filet)] overflow-y-auto border-y border-[var(--filet)] text-[0.9rem]">
          {clients.map((client) => (
            <li key={client.id} className="flex justify-between gap-[var(--s2)] py-[var(--s2)]">
              <span className="min-w-0 break-words">
                {client.user}
                <span className="block text-[0.78rem] text-[var(--gris)]">
                  {client.movements} mouvement(s)
                </span>
              </span>
              <span className="whitespace-nowrap font-bold">{formatCochons(client.balance)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">Aucun mouvement client.</p>
      )}

      <form onSubmit={submit} className="mt-[var(--s3)] card p-[var(--s3)]">
        <p className="font-bold">Correction exceptionnelle</p>
        <div className="mt-[var(--s2)] grid gap-[var(--s2)] sm:grid-cols-2">
          <label className="text-[0.85rem]">
            Client
            <AppSelect
              className="field mt-[2px]"
              value={form.user_id}
              onChange={(event) => setForm((current) => ({ ...current, user_id: event.target.value }))}
            >
              <option value="">Choisir un client</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.user} · {formatCochons(client.balance)}
                </option>
              ))}
            </AppSelect>
          </label>
          <label className="text-[0.85rem]">
            Cochons (+ ou -)
            <input
              type="number"
              step="0.25"
              min="-1000"
              max="1000"
              className="field mt-[2px]"
              value={form.points}
              onChange={(event) => setForm((current) => ({ ...current, points: event.target.value }))}
            />
          </label>
          <label className="text-[0.85rem] sm:col-span-2">
            Motif (obligatoire)
            <textarea
              className="field mt-[2px]"
              rows={2}
              maxLength={300}
              value={form.reason}
              onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))}
            />
          </label>
        </div>
        {error ? (
          <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--erreur)]" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="btn btn-primary mt-[var(--s2)] w-full" disabled={busy}>
          Enregistrer la correction
        </button>
      </form>
    </section>
  );
}