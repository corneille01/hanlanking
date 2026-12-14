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
import { useCart } from "@/lib/CartContext";

export function OptionPicker({ product, options, vendor }) {
  const { addItem } = useCart();
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState(1);
  const [selected, setSelected] = useState([]);

  const chosen = options.filter((option) => selected.includes(option.id));
  const unitPrice = product.price_xof + chosen.reduce((sum, o) => sum + (o.price_xof || 0), 0);

  const toggle = (id) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );

  const submit = () => {
    const result = addItem({ vendor, product, options: chosen, qty });
    if (result.conflict) {
      toast.error(
        `Votre panier contient déjà une commande chez ${result.vendorName}. Finalisez-la ou videz le panier.`,
      );
      return;
    }
    toast.success(`${product.name} ajouté au panier`);
    setOpen(false);
    setQty(1);
    setSelected([]);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className="btn btn-primary w-full text-[0.95rem]">
          Composer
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

        {options.length ? (
          <fieldset>
            <legend className="label">Accompagnements et sauces</legend>
            <div className="space-y-[var(--s2)]">
              {options.map((option) => (
                <label
                  key={option.id}
                  className="flex min-h-[var(--cible-min)] items-center gap-[var(--s3)] border border-[var(--filet)] px-[var(--s3)]"
                >
                  <input
                    type="checkbox"
                    className="h-[20px] w-[20px]"
                    checked={selected.includes(option.id)}
                    onChange={() => toggle(option.id)}
                  />
                  <span className="flex-1">{option.name}</span>
                  <span className="text-[0.9rem] text-[var(--gris)]">
                    {option.price_xof ? `+ ${formatXof(option.price_xof)}` : "inclus"}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}

        <div className="flex items-center justify-between gap-[var(--s4)]">
          <div className="flex items-center gap-[var(--s2)]">
            <button
              type="button"
              className="btn btn-outline h-[44px] w-[44px] px-0"
              onClick={() => setQty((value) => Math.max(1, value - 1))}
              aria-label="Diminuer la quantité"
            >
              <i className="fa-solid fa-minus" aria-hidden="true" />
            </button>
            <span className="min-w-[2ch] text-center font-bold" aria-live="polite">
              {qty}
            </span>
            <button
              type="button"
              className="btn btn-outline h-[44px] w-[44px] px-0"
              onClick={() => setQty((value) => Math.min(20, value + 1))}
              aria-label="Augmenter la quantité"
            >
              <i className="fa-solid fa-plus" aria-hidden="true" />
            </button>
          </div>
          <button type="button" className="btn btn-primary flex-1" onClick={submit}>
            Ajouter · {formatXof(unitPrice * qty)}
          </button>
        </div>

        <p className="aide">
          Contient du porc. Le prix définitif est recalculé par la plateforme au moment de la
          commande.
        </p>
      </DialogContent>
    </Dialog>
  );
}