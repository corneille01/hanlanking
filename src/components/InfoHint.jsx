import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/**
 * Pastille « i » : une explication courte, ouverte au toucher, à côté d'un
 * élément qui peut prêter à confusion. Le texte reste court et commercial.
 */
export function InfoHint({ label = "En savoir plus", children }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className="forme-ronde inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center border border-[var(--trait)] text-[0.72rem] font-bold leading-none text-[var(--lagune)]"
        >
          i
        </button>
      </PopoverTrigger>
      <PopoverContent className="max-w-[280px] text-[0.85rem] leading-[1.5]">{children}</PopoverContent>
    </Popover>
  );
}