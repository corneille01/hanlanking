import { useState } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { HanlanText } from "@/components/HanlanTerm";

/**
 * Sélection unique dans une feuille du bas (vaul). Le contrôle visible est un
 * bouton ; `value` et `onChange` restent l'API, et `name` garde la valeur dans
 * un formulaire parent via un champ caché.
 */
export function SingleSelectSheet({
  id,
  label,
  value,
  onChange,
  options = [],
  placeholder = "Choisir…",
  name,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.value === value);

  const pick = (next) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <>
      {name ? <input type="hidden" name={name} value={value ?? ""} /> : null}
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger asChild>
          <button
            id={id}
            type="button"
            disabled={disabled}
            aria-haspopup="listbox"
            className="field mt-[2px] flex items-center justify-between gap-[var(--s2)] text-left"
          >
            <span className={`min-w-0 flex-1 truncate ${current ? "" : "text-[var(--gris)]"}`}>
              {current ? <HanlanText info={false}>{current.label}</HanlanText> : placeholder}
            </span>
            <i
              className="fa-solid fa-chevron-down shrink-0 text-[0.875rem] text-[var(--gris)]"
              aria-hidden="true"
            />
          </button>
        </DrawerTrigger>
        <DrawerContent className="border-[var(--filet)] bg-[var(--surface)]">
          <DrawerHeader className="text-left">
            <DrawerTitle className="font-titre text-[1.1rem]">{label || placeholder}</DrawerTitle>
          </DrawerHeader>
          <ul
            role="listbox"
            aria-label={label || placeholder}
            className="max-h-[60vh] overflow-y-auto px-[var(--s3)]"
            style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom, 0px))" }}
          >
            {options.map((option) => {
              const active = option.value === value;
              return (
                <li key={option.value || "aucun"}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => pick(option.value)}
                    className={`flex min-h-[var(--cible-min)] w-full items-center justify-between gap-[var(--s2)] border-b border-[var(--filet)] px-[var(--s2)] text-left text-[0.95rem] ${
                      active ? "font-bold text-[var(--kpete)]" : ""
                    }`}
                  >
                    <span className="min-w-0 break-words">
                      <HanlanText info={false}>{option.label}</HanlanText>
                    </span>
                    {active ? (
                      <i className="fa-solid fa-check shrink-0" aria-hidden="true" />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </DrawerContent>
      </Drawer>
    </>
  );
}
