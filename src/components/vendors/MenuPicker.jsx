import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatXof } from "@/lib/format";
import { unitPriceOf, useCart } from "@/lib/CartContext";

const GROUP_LABELS = {
  accompagnement: "Accompagnements",
  sauce: "Sauces",
  supplement: "Suppléments",
};

const defaultCounts = (options) =>
  Object.fromEntries(
    options.map((option) => [option.id, Number(option.included_qty) || 0]),
  );

export function MenuPicker({ product, options, vendor }) {
  const { addItem } = useCart();
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState(1);
  const [counts, setCounts] = useState(() => defaultCounts(options));

  const lines = options.map((option) => ({ ...option, qty: counts[option.id] || 0 }));
  const unitPrice = unitPriceOf(product, lines);
  const groups = ["accompagnement", "sauce", "supplement"].filter((group) =>
    options.some((option) => (option.group || "accompagnement") === group),
  );

  const handleOpen = (next) => {
    setOpen(next);
    if (next) {
      setQty(1);
      setCounts(defaultCounts(options));
    }
  };

  const change = (option, delta) => {
    const max = Number(option.max_qty) || 6;
    setCounts((current) => ({
      ...current,
      [option.id]: Math.min(Math.max((current[option.id] || 0) + delta, 0), max),
    }));
  };

  const submit = () => {
    const result = addItem({ vendor, product, qty, options: lines });
    if (result.conflict) {
      toast.error(
        `Votre panier contient déjà une commande chez ${result.vendorName}. Finalisez-la ou videz le panier.`,
      );
      return;
    }
    toast.success(`${qty} × ${product.name} ajouté au panier`);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <button type="button" className="btn btn-primary w-full text-[0.95rem]">
          {product.category === "boisson" ? "Ajouter" : "Composer"}
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-titre text-[1.3rem]">{product.name}</DialogTitle>
          <DialogDescription>
            {formatXof(product.price_xof)} · {vendor.name}
          </DialogDescription>
        </DialogHeader>

        {product.sauce_composition ? (
          <p className="border border-[var(--filet)] p-[var(--s3)] text-[0.9rem] text-[var(--gris)]">
            <strong className="text-[var(--charbon)]">Sauce déclarée par le vendeur :</strong>{" "}
            {product.sauce_composition}
            {product.contains_blood ? " (contient du sang animal)" : ""}
          </p>
        ) : null}

        {groups.map((group) => (
          <fieldset key={group}>
            <legend className="label">{GROUP_LABELS[group]}</legend>
            <div className="space-y-[var(--s2)]">
              {options
                .filter((option) => (option.group || "accompagnement") === group)
                .map((option) => {
                  const included = Number(option.included_qty) || 0;
                  const max = Number(option.max_qty) || 6;
                  const count = counts[option.id] || 0;
                  const extra = Math.max(0, count - included);
                  return (
                    <div
                      key={option.id}
                      className="flex items-center gap-[var(--s3)] border border-[var(--filet)] p-[var(--s2)]"
                    >
                      <div className="flex-1">
                        <p className="font-semibold">{option.name}</p>
                        <p className="text-[0.8rem] text-[var(--gris)]">
                          {included > 0
                            ? `${included} inclus dans le menu`
                            : "non inclus dans le menu"}
                          {option.price_xof
                            ? ` · ${formatXof(option.price_xof)} par unité en plus`
                            : " · sans supplément"}
                        </p>
                        {extra > 0 && option.price_xof > 0 ? (
                          <p className="text-[0.8rem] font-bold text-[var(--kpete)]">
                            + {extra} × {formatXof(option.price_xof)} = {formatXof(extra * option.price_xof)}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-[var(--s2)]">
                        <button
                          type="button"
                          className="btn btn-outline h-[40px] w-[40px] px-0"
                          onClick={() => change(option, -1)}
                          disabled={count === 0}
                          aria-label={`Retirer un ${option.name}`}
                        >
                          <i className="fa-solid fa-minus" aria-hidden="true" />
                        </button>
                        <span className="min-w-[2ch] text-center font-bold" aria-live="polite">
                          {count}
                        </span>
                        <button
                          type="button"
                          className="btn btn-outline h-[40px] w-[40px] px-0"
                          onClick={() => change(option, 1)}
                          disabled={count >= max}
                          aria-label={`Ajouter un ${option.name}`}
                        >
                          <i className="fa-solid fa-plus" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </fieldset>
        ))}

        <div className="flex items-center justify-between gap-[var(--s4)] border-t border-[var(--filet)] pt-[var(--s3)]">
          <div className="flex items-center gap-[var(--s2)]">
            <button
              type="button"
              className="btn btn-outline h-[44px] w-[44px] px-0"
              onClick={() => setQty((value) => Math.max(1, value - 1))}
              aria-label="Diminuer le nombre de menus"
            >
              <i className="fa-solid fa-minus" aria-hidden="true" />
            </button>
            <span className="min-w-[2ch] text-center font-bold" aria-live="polite">
              {qty}
            </span>
            <button
              type="button"
              className="btn btn-outline h-[44px] w-[44px] px-0"
              onClick={() => setQty((value) => Math.min(50, value + 1))}
              aria-label="Augmenter le nombre de menus"
            >
              <i className="fa-solid fa-plus" aria-hidden="true" />
            </button>
          </div>
          <button type="button" className="btn btn-primary flex-1" onClick={submit}>
            Ajouter · {formatXof(unitPrice * qty)}
          </button>
        </div>

        <p className="aide">
          {formatXof(unitPrice)} l'unité, suppléments compris. Le prix définitif est recalculé par la
          plateforme au moment de la commande.
        </p>
      </DialogContent>
    </Dialog>
  );
}