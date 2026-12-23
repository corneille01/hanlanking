import { useEffect, useState } from "react";
import { formatXof } from "@/lib/format";
import { minAmountOf, normalizeAmount, toInt } from "@/lib/menu";

/** Montant d'une portion réglé au pas à pas (− / +), sans bouton « Ajouter ». */
export function AmountRow({ product, value, onChange }) {
  const [text, setText] = useState(value ? String(value) : "");
  const min = minAmountOf(product);
  const step = Math.max(1, toInt(product.amount_step_xof) || 100);
  const typed = toInt(text);
  const belowMinimum = text !== "" && typed > 0 && typed < min;

  useEffect(() => {
    setText(value ? String(value) : "");
  }, [value]);

  const apply = (raw) => {
    const next = normalizeAmount(raw, product);
    setText(next ? String(next) : "");
    onChange(next);
  };

  const decrease = () => {
    if (typed <= 0) return;
    apply(typed - step < min ? 0 : typed - step);
  };

  const increase = () => {
    apply(typed <= 0 ? min : typed + step);
  };

  return (
    <div className="w-full">
      <p className="text-center text-[0.85rem] font-bold" id={`montant-label-${product.menu_part}`}>
        Montant souhaité
      </p>
      <div className="mt-[var(--s2)] flex items-center justify-center gap-[var(--s2)]">
        <button
          type="button"
          className="btn btn-outline h-[44px] w-[44px] shrink-0 px-0"
          onClick={decrease}
          disabled={typed <= 0}
          aria-label={`Diminuer le montant de ${formatXof(step)}`}
        >
          <i className="fa-solid fa-minus" aria-hidden="true" />
        </button>
        <div className="flex min-w-0 items-center gap-[6px]">
          <input
            aria-labelledby={`montant-label-${product.menu_part}`}
            type="number"
            inputMode="numeric"
            min={0}
            step={step}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onBlur={() => apply(text)}
            className="field w-[104px] text-center text-[1rem] font-bold"
            placeholder="0"
          />
          <span className="text-[0.85rem] font-bold">FCFA</span>
        </div>
        <button
          type="button"
          className="btn btn-primary h-[44px] w-[44px] shrink-0 px-0"
          onClick={increase}
          aria-label={`Augmenter le montant de ${formatXof(step)}`}
        >
          <i className="fa-solid fa-plus" aria-hidden="true" />
        </button>
      </div>
      <p
        className={`mt-[var(--s2)] text-center text-[0.9rem] ${
          belowMinimum ? "font-bold text-[var(--erreur)]" : "aide"
        }`}
      >
        {belowMinimum
          ? `Minimum ${formatXof(min)} : ajoutez encore ${formatXof(min - typed)}.`
          : `Minimum ${formatXof(min)} · palier de ${formatXof(step)}`}
      </p>
    </div>
  );
}