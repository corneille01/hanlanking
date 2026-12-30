import { ask } from "@/lib/ask";
import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { deleteLexiconTerm, saveLexiconTerm } from "@/lib/server-fns";

const EMPTY = { id: "", term: "", language: "", meaning: "", description: "", position: 0 };

/** Gestion du vocabulaire : ajout, correction et suppression des termes publiés. */
export function LexiconAdmin({ terms }) {
  const router = useRouter();
  const save = useServerFn(saveLexiconTerm);
  const remove = useServerFn(deleteLexiconTerm);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const edit = (term) =>
    setForm({
      id: term.id,
      term: term.term || "",
      language: term.language || "",
      meaning: term.meaning || "",
      description: term.description || "",
      position: term.position ?? 0,
    });

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await save({
        data: {
          id: form.id || undefined,
          term: form.term,
          language: form.language,
          meaning: form.meaning,
          description: form.description,
          position: Number(form.position) || 0,
        },
      });
      toast.success(form.id ? "Terme mis à jour." : "Terme ajouté au lexique.");
      setForm(EMPTY);
      await router.invalidate();
    } catch (caught) {
      setError(caught?.message || "L'enregistrement a échoué.");
    } finally {
      setBusy(false);
    }
  };

  const drop = async (term) => {
    if (!(await ask(`Supprimer « ${term.term} » du lexique ?`, { confirm: "Supprimer" }))) return;
    setBusy(true);
    try {
      await remove({ data: { id: term.id } });
      toast.success("Terme supprimé.");
      if (form.id === term.id) setForm(EMPTY);
      await router.invalidate();
    } catch (caught) {
      toast.error(caught?.message || "La suppression a échoué.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="lexique-admin-titre">
      <h2 id="lexique-admin-titre" className="font-titre text-[1.3rem]">
        Lexique
      </h2>
      <p className="mt-[var(--s2)] text-[0.92rem] text-[var(--gris)]">
        Les termes publiés apparaissent sur la page « Lexique » et dans les vignettes de la carte des
        professionnels.
      </p>

      <ul className="mt-[var(--s4)] divide-y divide-[var(--filet)] border-y border-[var(--filet)]">
        {terms.map((term) => (
          <li
            key={term.id}
            className="flex flex-wrap items-center justify-between gap-[var(--s3)] py-[var(--s3)]"
          >
            <div className="min-w-0">
              <p className="font-bold">
                {term.term}
                {term.language ? ` · ${term.language}` : ""}
              </p>
              <p className="text-[0.9rem] text-[var(--gris)]">{term.meaning}</p>
            </div>
            <div className="flex items-center gap-[var(--s2)]">
              <button
                type="button"
                className="btn btn-outline h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                onClick={() => edit(term)}
              >
                Modifier
              </button>
              <button
                type="button"
                className="btn btn-danger h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                disabled={busy}
                onClick={() => drop(term)}
              >
                Supprimer
              </button>
            </div>
          </li>
        ))}
        {terms.length ? null : (
          <li className="py-[var(--s3)] text-[var(--gris)]">Aucun terme enregistré.</li>
        )}
      </ul>

      <form onSubmit={submit} className="card mt-[var(--s4)] grid gap-[var(--s3)] p-[var(--s4)] sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="lex-term">
            Terme
          </label>
          <input
            id="lex-term"
            className="field"
            value={form.term}
            onChange={set("term")}
            maxLength={60}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="lex-langue">
            Langue ou origine
          </label>
          <input
            id="lex-langue"
            className="field"
            value={form.language}
            onChange={set("language")}
            maxLength={60}
            placeholder="fon, yoruba…"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="lex-sens">
            Signification
          </label>
          <input
            id="lex-sens"
            className="field"
            value={form.meaning}
            onChange={set("meaning")}
            maxLength={200}
            required
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="lex-description">
            Explication culinaire (facultative)
          </label>
          <textarea
            id="lex-description"
            className="field"
            value={form.description}
            onChange={set("description")}
            maxLength={1200}
          />
        </div>
        <div>
          <label className="label" htmlFor="lex-ordre">
            Ordre d'affichage
          </label>
          <input
            id="lex-ordre"
            className="field"
            type="number"
            min="0"
            max="999"
            value={form.position}
            onChange={set("position")}
          />
        </div>
        <div className="flex items-end gap-[var(--s2)]">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Enregistrement…" : form.id ? "Enregistrer" : "Ajouter le terme"}
          </button>
          {form.id ? (
            <button type="button" className="btn btn-quiet" onClick={() => setForm(EMPTY)}>
              Annuler
            </button>
          ) : null}
        </div>
        {error ? (
          <p className="text-[0.9rem] text-[var(--erreur)] sm:col-span-2" role="status">
            {error}
          </p>
        ) : null}
      </form>
    </section>
  );
}