import { useEffect, useState } from "react";
import { formatXof } from "@/lib/format";
import { minAmountOf, normalizeAmount, toInt } from "@/lib/menu";

/** Saisie directe du montant souhaité, en FCFA, sans grammage. */
export function AmountRow({ product, value, onChange }) {
  const [text, setText] = useState(value ? String(value) : "");
  const min = minAmountOf(product);
  const step = Math.max(1, toInt(product.amount_step_xof) || 100);

  useEffect(() => {
    setText(value ? String(value) : "");
  }, [value]);

  const apply = (raw) => {
    const next = normalizeAmount(raw, product);
    setText(next ? String(next) : "");
    onChange(next);
  };

  const commit = () => apply(text);

  return (
    <div className="flex flex-wrap items-center gap-[var(--s2)]">
      <label htmlFor={`montant-${product.menu_part}`} className="text-[0.85rem] font-bold">
        Montant souhaité
      </label>
      <div className="flex items-center gap-[6px]">
        <input
          id={`montant-${product.menu_part}`}
          type="number"
          inputMode="numeric"
          min={min}
          step={step}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onBlur={commit}
          placeholder={String(min)}
          className="field w-[110px] text-right text-[1rem] font-bold"
        />
        <span className="text-[0.85rem] font-bold">FCFA</span>
      </div>
      <button
        type="button"
        className="btn btn-primary px-[var(--s3)] text-[0.85rem]"
        onClick={() => apply(text === "" ? min : text)}
      >
        <i className="fa-solid fa-plus" aria-hidden="true" />
        Ajouter
      </button>
      {value > 0 ? (
        <button
          type="button"
          className="btn btn-quiet px-[var(--s2)] text-[0.85rem]"
          onClick={() => apply(0)}
        >
          Retirer
        </button>
      ) : null}
      <p className="aide w-full">
        Minimum {formatXof(min)} · par palier de {formatXof(step)}
      </p>
    </div>
  );
}