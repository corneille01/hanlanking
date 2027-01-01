import { useMemo, useState } from "react";
import { Image } from "@/components/ui/image";
import { normalize } from "@/lib/format";
import { HanlanText } from "@/components/HanlanTerm";

/** Dictionnaire du hanlan : recherche, classement alphabétique et définitions. */
export function HanlanDictionary({ terms }) {
  const [query, setQuery] = useState("");
  const [letter, setLetter] = useState("");

  const sorted = useMemo(
    () => [...terms].sort((a, b) => (a.term || "").localeCompare(b.term || "", "fr")),
    [terms],
  );

  const filtered = sorted.filter((term) => {
    const initial = (term.term || "").slice(0, 1).toUpperCase();
    if (letter && initial !== letter) return false;
    if (!query.trim()) return true;
    const haystack = normalize(
      [term.term, term.meaning, term.description, term.language].filter(Boolean).join(" "),
    );
    return haystack.includes(normalize(query));
  });

  const groups = [];
  for (const term of filtered) {
    const initial = (term.term || "#").slice(0, 1).toUpperCase();
    let group = groups.find((item) => item.letter === initial);
    if (!group) {
      group = { letter: initial, items: [] };
      groups.push(group);
    }
    group.items.push(term);
  }

  const letters = [...new Set(sorted.map((term) => (term.term || "#").slice(0, 1).toUpperCase()))];

  return (
    <section aria-labelledby="dictionnaire-titre">
      <h2 id="dictionnaire-titre" className="font-titre text-[1.5rem]">
        Le dictionnaire
      </h2>
      <p className="justifie mesure mt-[var(--s2)] text-[var(--gris)]">
        Comprendre ce que l'on commande commence par les mots. Chaque terme est présenté avec sa
        langue d'origine, son sens et son usage culinaire. Ces définitions sont publiées pour être
        relues et corrigées par des personnes ressources.
      </p>

      <div className="mt-[var(--s4)]">
        <label className="label" htmlFor="dictionnaire-recherche">
          Rechercher un mot
        </label>
        <input
          id="dictionnaire-recherche"
          type="search"
          className="field"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="kpètè, akassa, sauce…"
        />
      </div>

      {letters.length ? (
        <nav aria-label="Classement alphabétique" className="mt-[var(--s3)] flex flex-wrap gap-[6px]">
          <button
            type="button"
            className={`btn h-[var(--cible-min)] px-[var(--s2)] text-[0.875rem] ${letter ? "btn-outline" : "btn-primary"}`}
            onClick={() => setLetter("")}
          >
            Tout
          </button>
          {letters.map((item) => (
            <button
              key={item}
              type="button"
              className={`btn h-[var(--cible-min)] w-[var(--cible-min)] px-0 text-[0.875rem] ${letter === item ? "btn-primary" : "btn-outline"}`}
              aria-pressed={letter === item}
              onClick={() => setLetter(letter === item ? "" : item)}
            >
              {item}
            </button>
          ))}
        </nav>
      ) : null}

      {groups.length ? (
        <div className="mt-[var(--s4)] space-y-[var(--s5)]">
          {groups.map((group) => (
            <div key={group.letter}>
              <h3 className="font-titre text-[1.1rem] text-[var(--kpete)]">{group.letter}</h3>
              <ul className="mt-[var(--s2)] divide-y divide-[var(--filet)] border-y border-[var(--filet)]">
                {group.items.map((term) => (
                  <li key={term.id} className="flex gap-[var(--s3)] py-[var(--s3)]">
                    <div className="h-[64px] w-[64px] shrink-0 overflow-hidden border border-[var(--filet)] bg-[var(--cendre-2)]">
                      {term.image_url ? (
                        <Image
                          src={term.image_url}
                          alt={term.image_alt || term.term}
                          fittingType="fill"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span
                          className="flex h-full w-full items-center justify-center font-titre text-[1.4rem] text-[var(--kpete)]"
                          aria-hidden="true"
                        >
                          {term.term?.slice(0, 1)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="break-words font-titre text-[1.05rem]"><HanlanText>{term.term}</HanlanText></h4>
                      <p className="text-[0.78rem] text-[var(--gris)]">
                        {[term.language, term.pronunciation].filter(Boolean).join(" · ")}
                      </p>
                      <p className="mt-[var(--s1)] break-words font-bold"><HanlanText>{term.meaning}</HanlanText></p>
                      {term.description ? (
                        <p className="justifie mt-[var(--s1)] break-words text-[0.92rem] text-[var(--gris)]">
                          <HanlanText>{term.description}</HanlanText>
                        </p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-[var(--s4)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
          Aucun terme ne correspond à cette recherche.
        </p>
      )}
    </section>
  );
}
