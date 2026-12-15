import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Image } from "@/components/ui/image";
import { formatXof } from "@/lib/format";
import { unitPriceOf, useCart } from "@/lib/CartContext";
import { OptionTile } from "@/components/vendors/OptionTile";

const SINGLE = ["base", "accompagnement"];

const STEPS = [
  ["base", "Votre base", "Cochez votre base puis saisissez le montant voulu en FCFA."],
  ["accompagnement", "L'accompagnement", "Le premier est inclus dans le menu, les suivants sont facturés."],
  ["garniture", "Les garnitures", "Piment, oignon, tomate : sans supplément."],
  ["supplement", "Les suppléments", "Facturés au poids, par palier de 100 FCFA."],
];

export const BASE_MIN = 5; // 5 paliers = 500 FCFA de base

const defaultQty = (option) => {
  const included = Number(option.included_qty) || 0;
  if (option.group === "base") return BASE_MIN;
  if (option.group === "accompagnement") return included;
  return 0;
};

const initialCounts = (options) => {
  const counts = Object.fromEntries(options.map((option) => [option.id, 0]));
  for (const group of SINGLE) {
    const groupOptions = options.filter((option) => option.group === group);
    const fallback = groupOptions.find((option) => option.is_default) || groupOptions[0];
    if (fallback) counts[fallback.id] = defaultQty(fallback);
  }
  return counts;
};

export function MenuBuilder({ product, options, vendor }) {
  const { addItem } = useCart();
  const [open, setOpen] = useState(false);
  const [counts, setCounts] = useState(() => initialCounts(options));

  const lines = options.map((option) => ({ ...option, qty: counts[option.id] || 0 }));
  const total = unitPriceOf(product, lines);

  const handleOpen = (next) => {
    setOpen(next);
    if (next) setCounts(initialCounts(options));
  };

  const select = (option) => {
    setCounts((current) => {
      if (SINGLE.includes(option.group) && (current[option.id] || 0) > 0) return current;
      const updated = { ...current };
      if (SINGLE.includes(option.group)) {
        for (const other of options) {
          if (other.group === option.group && other.id !== option.id) updated[other.id] = 0;
        }
      }
      updated[option.id] = defaultQty(option) || 1;
      return updated;
    });
  };

  const step = (option, delta) => {
    setCounts((current) => {
      const max = Number(option.max_qty) || 6;
      const floor = option.group === "base" ? BASE_MIN : 0;
      const next = Math.min(Math.max((current[option.id] || 0) + delta, floor), max);
      return { ...current, [option.id]: next };
    });
  };

  // Le client saisit un montant en FCFA : on le convertit en paliers de 100 FCFA.
  const setAmount = (option, value) => {
    setCounts((current) => {
      const palier = Number(option.price_xof) || 100;
      const max = Number(option.max_qty) || 40;
      const paliers = Math.round((Number(value) || 0) / palier);
      return { ...current, [option.id]: Math.min(Math.max(paliers, BASE_MIN), max) };
    });
  };

  const submit = () => {
    const result = addItem({ vendor, product, qty: 1, options: lines });
    if (result.conflict) {
      toast.error(
        `Votre panier contient déjà une commande chez ${result.vendorName}. Finalisez-la ou videz le panier.`,
      );
      return;
    }
    toast.success(`${product.name} ajouté au panier`);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <button type="button" className="btn btn-primary w-full">
          Composer
        </button>
      </DialogTrigger>

      <DialogContent className="max-h-[92vh] overflow-y-auto p-0 sm:max-w-lg">
        <div className="aspect-[16/9] overflow-hidden bg-[var(--cendre-2)]">
          <Image
            src={product.image_url}
            alt={product.image_alt || product.name}
            fittingType="fill"
            className="h-full w-full object-cover"
          />
        </div>

        <div className="px-[var(--s4)] pt-[var(--s3)]">
          <DialogTitle className="font-titre text-[1.35rem]">{product.name}</DialogTitle>
          <DialogDescription className="text-[0.9rem] text-[var(--gris)]">
            {vendor.name} · vous composez votre menu, le prix se met à jour.
          </DialogDescription>
        </div>

        <div className="space-y-[var(--s4)] px-[var(--s4)] py-[var(--s4)]">
          {STEPS.map(([group, title, hint]) => {
            const groupOptions = options
              .filter((option) => option.group === group)
              .sort((a, b) => (a.position || 0) - (b.position || 0));
            if (!groupOptions.length) return null;
            return (
              <fieldset key={group}>
                <legend className="font-titre text-[1.05rem]">{title}</legend>
                <p className="mb-[var(--s2)] text-[0.82rem] text-[var(--gris)]">{hint}</p>
                <div className="space-y-[var(--s2)]">
                  {groupOptions.map((option) => (
                    <OptionTile
                      key={option.id}
                      option={option}
                      count={counts[option.id] || 0}
                      onSelect={select}
                      onStep={step}
                      onAmount={setAmount}
                    />
                  ))}
                </div>
              </fieldset>
            );
          })}
        </div>

        <div className="sticky bottom-0 border-t border-[var(--filet)] bg-[var(--surface)] p-[var(--s4)]">
          <button type="button" className="btn btn-primary w-full" onClick={submit}>
            Ajouter au panier · {formatXof(total)}
          </button>
          <p className="aide mt-[var(--s2)]">
            Le prix définitif est recalculé par la plateforme au moment de la commande.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}