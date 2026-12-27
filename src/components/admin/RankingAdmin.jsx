import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { recomputeRanking, saveRankingSettings } from "@/lib/server-fns-ranking";

const dateLabel = (date) =>
  date
    ? new Date(`${date}T12:00:00Z`).toLocaleDateString("fr-FR", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Africa/Porto-Novo",
      })
    : "";

/** Administration du classement quotidien : seuil, historique, recalcul tracé. */
export function RankingAdmin({ history, settings }) {
  const router = useRouter();
  const saveSettings = useServerFn(saveRankingSettings);
  const recompute = useServerFn(recomputeRanking);
  const [minReviews, setMinReviews] = useState(settings.min_reviews);
  const [busy, setBusy] = useState("");

  const latest = history[0] || null;

  const submitSettings = async (event) => {
    event.preventDefault();
    setBusy("settings");
    try {
      await saveSettings({ data: { min_reviews: Number(minReviews) } });
      toast.success("Seuil enregistré. Le prochain calcul l'appliquera.");
      await router.invalidate();
    } catch (caught) {
      toast.error(caught?.message || "Le seuil n'a pas pu être enregistré.");
    } finally {
      setBusy("");
    }
  };

  const runRecompute = async () => {
    setBusy("compute");
    try {
      const saved = await recompute({ data: {} });
      toast.success(
        `Classement du ${saved.date} recalculé : ${(saved.entries || []).length} professionnel(s).`,
      );
      await router.invalidate();
    } catch (caught) {
      toast.error(caught?.message || "Le recalcul a échoué.");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-[var(--s5)]">
      <section className="card p-[var(--s4)]">
        <h2 className="font-titre text-[1.15rem]">Classement du jour</h2>
        {latest ? (
          <>
            <p className="mt-[var(--s1)] text-[0.85rem] text-[var(--gris)]">
              {dateLabel(latest.date)} - {latest.reviews_considered} avis pris en compte -{" "}
              {latest.eligible_count} professionnel(s) éligible(s) - seuil {latest.min_reviews} avis
              - calcul {latest.computed_by === "manuel" ? "manuel" : "automatique"}
            </p>
            {latest.status === "erreur" ? (
              <p className="mt-[var(--s2)] border border-[var(--erreur)] p-[var(--s2)] text-[0.9rem] text-[var(--erreur)]">
                <i className="fa-solid fa-triangle-exclamation mr-[var(--s2)]" aria-hidden="true" />
                {latest.error || "Le calcul a échoué."}
              </p>
            ) : null}
            {latest.entries?.length ? (
              <ol className="mt-[var(--s3)] space-y-[var(--s2)]">
                {latest.entries.map((entry) => (
                  <li
                    key={entry.vendor_id}
                    className="flex flex-wrap items-center justify-between gap-[var(--s2)] border-b border-[var(--filet)] pb-[var(--s2)] text-[0.9rem]"
                  >
                    <span className="min-w-0 break-words text-start">
                      <strong>{entry.rank}. {entry.vendor_name}</strong>
                      {entry.commune ? ` - ${entry.commune}` : ""}
                    </span>
                    <span className="text-[var(--gris)]">
                      {entry.average} / 5 - {entry.reviews} avis - score {entry.score}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
                Aucun professionnel éligible pour cette date.
              </p>
            )}
          </>
        ) : (
          <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
            Aucun classement enregistré pour le moment.
          </p>
        )}
        <button
          type="button"
          className="btn btn-outline mt-[var(--s3)] text-[0.9rem]"
          onClick={runRecompute}
          disabled={busy === "compute"}
        >
          <i className="fa-solid fa-rotate" aria-hidden="true" />
          {busy === "compute" ? "Recalcul…" : "Relancer le calcul du jour"}
        </button>
      </section>

      <section className="card p-[var(--s4)]">
        <h2 className="font-titre text-[1.15rem]">Critères de calcul</h2>
        <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
          Score de Wilson (borne basse à 95 %) : la note moyenne est pondérée par le nombre d'avis
          vérifiés, de sorte qu'un seul 5 étoiles ne devance pas un établissement régulier. Seuls
          les avis rattachés à une commande, publiés, un par commande et jamais écrits par le
          propriétaire sont retenus. Départage : score, puis note, puis nombre d'avis, puis nom.
        </p>
        <form onSubmit={submitSettings} className="mt-[var(--s3)] flex flex-wrap items-end gap-[var(--s2)]">
          <label className="text-[0.85rem]">
            <span className="font-bold">Seuil minimal d'avis vérifiés</span>
            <input
              type="number"
              min="1"
              max="100"
              className="field mt-[2px] w-[120px]"
              value={minReviews}
              onChange={(event) => setMinReviews(event.target.value)}
            />
          </label>
          <button type="submit" className="btn btn-primary text-[0.9rem]" disabled={busy === "settings"}>
            {busy === "settings" ? "Enregistrement…" : "Enregistrer le seuil"}
          </button>
        </form>
      </section>

      <section className="card p-[var(--s4)]">
        <h2 className="font-titre text-[1.15rem]">Historique</h2>
        {history.length ? (
          <div className="mt-[var(--s3)] overflow-x-auto">
            <table className="w-full min-w-[560px] text-[0.85rem]">
              <thead>
                <tr className="border-b border-[var(--filet)] text-left">
                  <th className="py-[var(--s2)]">Date</th>
                  <th className="py-[var(--s2)]">Éligibles</th>
                  <th className="py-[var(--s2)]">Avis</th>
                  <th className="py-[var(--s2)]">Origine</th>
                  <th className="py-[var(--s2)]">Podium</th>
                </tr>
              </thead>
              <tbody>
                {history.map((row) => (
                  <tr key={row.id} className="border-b border-[var(--filet)]">
                    <td className="py-[var(--s2)] whitespace-nowrap">{dateLabel(row.date)}</td>
                    <td className="py-[var(--s2)]">{row.eligible_count}</td>
                    <td className="py-[var(--s2)]">{row.reviews_considered}</td>
                    <td className="py-[var(--s2)]">
                      {row.computed_by === "manuel" ? "manuel" : "auto"}
                    </td>
                    <td className="py-[var(--s2)]">
                      {(row.entries || []).map((entry) => entry.vendor_name).join(", ") ||
                        (row.status === "erreur" ? "erreur" : "-")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
            L'historique se remplira dès le premier calcul quotidien.
          </p>
        )}
      </section>
    </div>
  );
}