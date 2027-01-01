import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { normalize } from "@/lib/format";
import { HanlanText } from "@/components/HanlanTerm";

/** Vignette explicative pour un terme local (kpètè, akassa, piron, atan…). */
export function TermHint({ label, term, lexicon = [] }) {
  if (typeof label === "string" && /\bhanlan\b/i.test(label)) {
    return <HanlanText>{label}</HanlanText>;
  }

  const key = normalize(term || label);
  const entry = lexicon.find((item) => {
    const candidate = normalize(item.term);
    return candidate === key || (item.slug && normalize(item.slug) === key);
  });

  if (!entry) return <>{label}</>;

  return (
    <span className="inline-flex items-center gap-[6px]">
      <span>{label}</span>
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="inline-flex h-[var(--cible-min)] w-[var(--cible-min)] shrink-0 items-center justify-center border border-[var(--filet)] text-[0.875rem] text-[var(--lagune)] hover:bg-[var(--cendre-2)]"
            aria-label={`Définition de ${entry.term}`}
          >
            <i className="fa-solid fa-circle-info" aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[min(300px,calc(100vw-2rem))] border-[var(--filet)] bg-[var(--surface)] p-[var(--s4)]"
        >
          <p className="font-titre text-[1rem]">{entry.term}</p>
          {entry.language ? (
            <p className="text-[0.8rem] text-[var(--gris)]">{entry.language}</p>
          ) : null}
          <p className="justifie mt-[var(--s2)] text-[0.9rem] font-bold">{entry.meaning}</p>
          {entry.description ? (
            <p className="justifie mt-[var(--s2)] text-[0.85rem] text-[var(--gris)]">
              {entry.description}
            </p>
          ) : null}
        </PopoverContent>
      </Popover>
    </span>
  );
}
