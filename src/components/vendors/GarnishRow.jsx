import { Image } from "@/components/ui/image";
import { formatXof } from "@/lib/format";
import { TermHint } from "@/components/TermHint";

const MAX_TRANCHES = 8;

/** Une garniture : quantité incluse + suppléments par tranches de 5 g. */
export function GarnishRow({ item, lexicon, onTranches }) {
  const canAdd = item.extra_tranches < MAX_TRANCHES;

  return (
    <li className="flex items-center gap-[var(--s3)] py-[var(--s3)]">
      <div className="h-[56px] w-[56px] shrink-0 overflow-hidden bg-[var(--cendre-2)]">
        <Image
          src={item.image_url}
          alt={item.image_alt || item.name}
          fittingType="fill"
          className="h-full w-full object-cover"
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-bold leading-tight">
          <TermHint label={item.name} lexicon={lexicon} />
        </p>
        <p className="aide">
          {item.included_grams} g inclus
          {item.price_xof > 0
            ? ` · supplément ${formatXof(item.price_xof)} / ${item.supplement_step_grams} g`
            : " · supplément offert"}
        </p>
        {item.line_xof > 0 ? (
          <p className="text-[0.85rem] font-bold">{formatXof(item.line_xof)}</p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-[var(--s1)]">
        <button
          type="button"
          className="btn btn-outline h-[38px] w-[38px] px-0"
          aria-label={`Retirer ${item.supplement_step_grams} g de ${item.name}`}
          disabled={item.extra_tranches === 0}
          onClick={() => onTranches(item.extra_tranches - 1)}
        >
          <i className="fa-solid fa-minus" aria-hidden="true" />
        </button>
        <span className="min-w-[46px] text-center text-[0.9rem] font-bold">
          {item.extra_grams} g
        </span>
        <button
          type="button"
          className="btn btn-outline h-[38px] w-[38px] px-0"
          aria-label={`Ajouter ${item.supplement_step_grams} g de ${item.name}`}
          disabled={!canAdd}
          onClick={() => onTranches(item.extra_tranches + 1)}
        >
          <i className="fa-solid fa-plus" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}