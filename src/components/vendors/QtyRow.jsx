import { Image } from "@/components/ui/image";
import { formatXof } from "@/lib/format";
import { TermHint } from "@/components/TermHint";

const MAX_QTY = 20;

/** Une ligne d'accompagnement ou de boisson, avec sa quantité. */
export function QtyRow({ item, lexicon, onChange }) {
  return (
    <li className="flex flex-wrap items-center gap-x-[var(--s3)] gap-y-[var(--s2)] py-[var(--s3)]">
      <div className="h-[44px] w-[44px] shrink-0 overflow-hidden bg-[var(--cendre-2)]">
        <Image
          src={item.image_url}
          alt={item.image_alt || item.name}
          fittingType="fill"
          className="h-full w-full object-cover"
        />
      </div>
      <div className="min-w-0 flex-1 basis-[130px]">
        <p className="break-words font-bold leading-tight">
          <TermHint label={item.name} lexicon={lexicon} />
        </p>
        <p className="aide">{formatXof(item.price_xof)} l'unité</p>
        {item.line_xof > 0 ? (
          <p className="text-[0.85rem] font-bold">{formatXof(item.line_xof)}</p>
        ) : null}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-[6px]">
        <button
          type="button"
          className="btn btn-outline h-[var(--cible-min)] w-[var(--cible-min)] shrink-0 px-0"
          aria-label={`Retirer un ${item.name}`}
          disabled={item.qty === 0}
          onClick={() => onChange(item.qty - 1)}
        >
          <i className="fa-solid fa-minus" aria-hidden="true" />
        </button>
        <span className="min-w-[24px] text-center font-bold">{item.qty}</span>
        <button
          type="button"
          className="btn btn-outline h-[var(--cible-min)] w-[var(--cible-min)] shrink-0 px-0"
          aria-label={`Ajouter un ${item.name}`}
          disabled={item.qty >= MAX_QTY}
          onClick={() => onChange(item.qty + 1)}
        >
          <i className="fa-solid fa-plus" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}