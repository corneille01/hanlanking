import { useEffect, useState } from "react";
import { Image } from "@/components/ui/image";
import { formatGrammes, formatXof } from "@/lib/format";

const priceLabel = (option) => {
  const included = Number(option.included_qty) || 0;
  if (option.unit === "gramme") {
    return `${formatXof(option.price_xof)} les ${formatGrammes(option.gram_step)}`;
  }
  if (option.group === "garniture" || !option.price_xof) return "Sans supplément";
  if (included > 0) return `${included} inclus · ${formatXof(option.price_xof)} l'unité en plus`;
  return `${formatXof(option.price_xof)} l'unité`;
};

export function OptionTile({ option, count, onSelect, onStep, onAmount }) {
  const selected = count > 0;
  const included = Number(option.included_qty) || 0;
  const max = Number(option.max_qty) || 6;
  const extra = Math.max(0, count - included);
  const isBase = option.group === "base";
  const steppable = isBase || option.group === "accompagnement" || option.group === "supplement";
  const quantityLabel =
    option.unit === "gramme" ? formatGrammes(count * (option.gram_step || 0)) : `${count}`;

  const amount = count * (option.price_xof || 100);
  const [draft, setDraft] = useState(String(amount));

  useEffect(() => {
    setDraft(String(amount));
  }, [amount]);

  const head = (
    <button
      type="button"
      onClick={() => onSelect(option)}
      aria-pressed={selected}
      className="flex w-full min-w-0 flex-1 items-center gap-[var(--s3)] p-[var(--s2)] text-left"
    >
      <span className="block h-[56px] w-[56px] shrink-0 overflow-hidden bg-[var(--cendre-2)]">
        <Image
          src={option.image_url}
          alt={option.image_alt || option.name}
          fittingType="fill"
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold leading-tight">{option.name}</span>
        <span className="block text-[0.82rem] text-[var(--gris)]">{priceLabel(option)}</span>
        {extra > 0 && !isBase ? (
          <span className="block text-[0.82rem] font-bold text-[var(--kpete)]">
            + {formatXof(extra * (option.price_xof || 0))}
          </span>
        ) : null}
      </span>
      <span
        aria-hidden="true"
        className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center border ${
          selected
            ? "border-[var(--kpete)] bg-[var(--kpete)] text-[var(--sur-kpete)]"
            : "border-[var(--trait)]"
        } ${option.group === "garniture" || option.group === "supplement" ? "" : "rounded-full"}`}
      >
        {selected ? <i className="fa-solid fa-check text-[0.7rem]" /> : null}
      </span>
    </button>
  );

  if (isBase) {
    return (
      <div
        className={`border ${selected ? "border-[var(--kpete)] bg-[var(--cendre)]" : "border-[var(--filet)]"}`}
      >
        {head}
        {selected ? (
          <div className="flex flex-wrap items-center justify-between gap-[var(--s2)] border-t border-[var(--filet)] px-[var(--s2)] py-[var(--s2)]">
            <label className="text-[0.82rem] font-bold" htmlFor={`montant-${option.id}`}>
              Montant voulu
            </label>
            <div className="flex items-center gap-[var(--s1)]">
              <button
                type="button"
                className="btn btn-outline h-[38px] w-[38px] px-0"
                onClick={() => onStep(option, -1)}
                disabled={count <= 5}
                aria-label={`Réduire le montant de ${option.name}`}
              >
                <i className="fa-solid fa-minus text-[0.8rem]" aria-hidden="true" />
              </button>
              <span className="relative block">
                <input
                  id={`montant-${option.id}`}
                  type="number"
                  inputMode="numeric"
                  min={500}
                  max={max * (option.price_xof || 100)}
                  step={100}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value.replace(/\D/g, ""))}
                  onBlur={() => onAmount(option, Number(draft))}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") event.currentTarget.blur();
                  }}
                  className="field h-[38px] w-[112px] pr-[42px] text-right font-bold"
                />
                <span className="pointer-events-none absolute right-[var(--s2)] top-1/2 -translate-y-1/2 text-[0.72rem] font-bold text-[var(--gris)]">
                  FCFA
                </span>
              </span>
              <button
                type="button"
                className="btn btn-outline h-[38px] w-[38px] px-0"
                onClick={() => onStep(option, 1)}
                disabled={count >= max}
                aria-label={`Augmenter le montant de ${option.name}`}
              >
                <i className="fa-solid fa-plus text-[0.8rem]" aria-hidden="true" />
              </button>
            </div>
            <p className="w-full text-[0.78rem] text-[var(--gris)]">
              ≈ {formatGrammes(count * (option.gram_step || 0))} de {option.name.toLowerCase()}
            </p>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={`flex items-center gap-[var(--s2)] border ${
        selected ? "border-[var(--kpete)] bg-[var(--cendre)]" : "border-[var(--filet)]"
      }`}
    >
      {head}
      {selected && steppable ? (
        <div className="flex shrink-0 items-center gap-[var(--s1)] pr-[var(--s2)]">
          <button
            type="button"
            className="btn btn-outline h-[38px] w-[38px] px-0"
            onClick={() => onStep(option, -1)}
            aria-label={`Retirer ${option.name}`}
          >
            <i className="fa-solid fa-minus text-[0.8rem]" aria-hidden="true" />
          </button>
          <span className="min-w-[4ch] text-center text-[0.9rem] font-bold" aria-live="polite">
            {quantityLabel}
          </span>
          <button
            type="button"
            className="btn btn-outline h-[38px] w-[38px] px-0"
            onClick={() => onStep(option, 1)}
            disabled={count >= max}
            aria-label={`Ajouter ${option.name}`}
          >
            <i className="fa-solid fa-plus text-[0.8rem]" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}