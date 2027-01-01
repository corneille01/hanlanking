import { formatXof } from "@/lib/format";
import { HanlanText } from "@/components/HanlanTerm";

/** Récapitulatif détaillé de la carte composée, identique partout. */
export function MenuRecap({ menu, emptyText = "Votre commande est encore vide." }) {
  if (!menu || !menu.lines?.length) {
    return <p className="text-[0.9rem] text-[var(--gris)]">{emptyText}</p>;
  }

  return (
    <div>
      <ul className="divide-y divide-[var(--filet)]">
        {menu.lines.map((line, index) => (
          <li
            key={`${line.label}-${index}`}
            className="flex items-start justify-between gap-[var(--s3)] py-[var(--s2)] text-[0.92rem]"
          >
            <span className="min-w-0">
              <HanlanText>
                {line.label}
                {line.detail ? (
                  <span className="block text-[0.8rem] text-[var(--gris)]">{line.detail}</span>
                ) : null}
              </HanlanText>
            </span>
            <span className="whitespace-nowrap font-bold">{formatXof(line.amount_xof)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-[var(--s3)] flex items-center justify-between border-t border-[var(--filet)] pt-[var(--s3)]">
        <span className="font-bold">Sous-total</span>
        <span className="font-titre text-[1.2rem] font-bold">{formatXof(menu.subtotal_xof)}</span>
      </div>
    </div>
  );
}
