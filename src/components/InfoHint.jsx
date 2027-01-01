import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/**
 * Pastille « i » : une explication courte, ouverte au toucher, à côté d'un
 * élément qui peut prêter à confusion. Le texte reste court et commercial.
 */
export function InfoHint({ label = "En savoir plus", children, compact = false }) {
  const size = compact ? "h-[18px] w-[18px] text-[0.62rem]" : "h-[22px] w-[22px] text-[0.72rem]";
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className={`forme-ronde inline-flex ${size} shrink-0 items-center justify-center border border-[var(--trait)] font-bold leading-none text-[var(--lagune)]`}
        >
          i
        </button>
      </PopoverTrigger>
      <PopoverContent className="max-w-[280px] text-[0.85rem] leading-[1.5]">{children}</PopoverContent>
    </Popover>
  );
}
