import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCart } from "@/lib/CartContext";
import { DRINK_FAMILIES, PART_LABELS, PLAT_PARTS, buildMenu, emptyDraft } from "@/lib/menu";
import { AmountRow } from "@/components/vendors/AmountRow";
import { GarnishRow } from "@/components/vendors/GarnishRow";
import { QtyRow } from "@/components/vendors/QtyRow";
import { MenuRecap } from "@/components/vendors/MenuRecap";
import { TermHint } from "@/components/TermHint";

const MAX_TRANCHES = 8;

const SectionTitle = ({ step, children }) => (
  <h3 className="font-titre text-[1.15rem] uppercase tracking-[0.02em]">
    <span className="mr-[var(--s2)] text-[0.85rem] font-bold text-[var(--kpete)]" aria-hidden="true">
      {step}
    </span>
    {children}
  </h3>
);

/**
 * Carte unique du professionnel : les six parties de la composition.
 * Le prix affiché vient du même moteur que celui utilisé par le serveur.
 */
export function MenuComposer({ vendor, products, lexicon = [], focusPart }) {
  const navigate = useNavigate();
  const { cart, setMenu } = useCart();
  const [draft, setDraft] = useState(emptyDraft);
  const [touched, setTouched] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (touched) return;
    if (cart.vendor && cart.vendor.id === vendor.id && cart.draft) setDraft(cart.draft);
  }, [cart, touched, vendor.id]);

  // Le parcours « Commander » ouvre directement la catégorie choisie.
  useEffect(() => {
    if (!focusPart) return;
    const target = document.getElementById(`carte-${focusPart}`);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [focusPart]);

  const menu = useMemo(() => buildMenu(products, draft), [products, draft]);

  const patch = (next) => {
    setTouched(true);
    setDraft((current) => ({ ...current, ...next }));
  };

  const available = products.filter((product) => product.is_available !== false);
  const platOf = (part) => available.find((product) => product.menu_part === part);

  const hasAny =
    PLAT_PARTS.some((part) => platOf(part)) ||
    menu.garnitures.length + menu.accompagnements.length + menu.boissons.length > 0;

  if (!hasAny) {
    return (
      <p className="border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
        La carte de ce professionnel n'est pas encore publiée.
      </p>
    );
  }

  const drinkGroups = DRINK_FAMILIES.map((family) => ({
    ...family,
    items: menu.boissons.filter((item) => (item.drink_family || "autre") === family.key),
  })).filter((family) => family.items.length);

  const confirm = () => {
    const { replaced } = setMenu(vendor, draft);
    if (replaced) {
      toast.message("Votre panier a été remplacé", {
        description: `Il contenait une commande chez ${cart.vendor?.name}.`,
      });
    } else {
      toast.success("Votre commande est ajoutée au panier.");
    }
    setOpen(false);
    navigate({ to: "/panier" });
  };

  let step = 0;

  return (
    <div className="grid gap-[var(--s5)] lg:grid-cols-[1.6fr_1fr] lg:items-start">
      <div>
        {PLAT_PARTS.map((part) => {
          const product = platOf(part);
          if (!product) return null;
          step += 1;
          return (
            <div
              key={part}
              id={`carte-${part}`}
              className="scroll-mt-[84px] border-t border-[var(--filet)] py-[var(--s4)] first:border-t-0 first:pt-0"
            >
              <SectionTitle step={step}>
                <TermHint label={product.name || PART_LABELS[part]} lexicon={lexicon} />
              </SectionTitle>
              {product.description ? (
                <p className="justifie mt-[var(--s2)] text-[0.92rem] text-[var(--gris)]">
                  {product.description}
                </p>
              ) : null}
              <div className="mt-[var(--s3)]">
                <AmountRow
                  product={product}
                  value={menu.amounts[part]}
                  onChange={(value) =>
                    patch({ amounts: { ...draft.amounts, [part]: value } })
                  }
                />
              </div>
            </div>
          );
        })}

        {menu.garnitures.length ? (
          <div id="carte-garniture" className="scroll-mt-[84px] border-t border-[var(--filet)] py-[var(--s4)]">
            <SectionTitle step={++step}>{PART_LABELS.garniture}</SectionTitle>
            <p className="aide mt-[var(--s2)]">
              Les garnitures de base sont incluses. Au-delà, chaque tranche de{" "}
              {menu.garnitures[0].supplement_step_grams} g est facturée.
            </p>
            <ul className="mt-[var(--s2)] divide-y divide-[var(--filet)]">
              {menu.garnitures.map((item) => (
                <GarnishRow
                  key={item.id}
                  item={item}
                  lexicon={lexicon}
                  onTranches={(value) =>
                    patch({
                      garnitures: {
                        ...draft.garnitures,
                        [item.id]: Math.min(Math.max(value, 0), MAX_TRANCHES),
                      },
                    })
                  }
                />
              ))}
            </ul>
          </div>
        ) : null}

        {menu.accompagnements.length ? (
          <div id="carte-accompagnement" className="scroll-mt-[84px] border-t border-[var(--filet)] py-[var(--s4)]">
            <SectionTitle step={++step}>{PART_LABELS.accompagnement}</SectionTitle>
            <p className="aide mt-[var(--s2)]">
              Vendus à l'unité, aucun accompagnement n'est inclus dans le prix du menu.
            </p>
            <ul className="mt-[var(--s2)] divide-y divide-[var(--filet)]">
              {menu.accompagnements.map((item) => (
                <QtyRow
                  key={item.id}
                  item={item}
                  lexicon={lexicon}
                  onChange={(value) =>
                    patch({ accompagnements: { ...draft.accompagnements, [item.id]: value } })
                  }
                />
              ))}
            </ul>
          </div>
        ) : null}

        {menu.boissons.length ? (
          <div id="carte-boisson" className="scroll-mt-[84px] border-t border-[var(--filet)] py-[var(--s4)]">
            <SectionTitle step={++step}>{PART_LABELS.boisson}</SectionTitle>
            {drinkGroups.map((family) => (
              <div key={family.key} className="mt-[var(--s3)]">
                <h4 className="text-[0.9rem] font-bold text-[var(--gris)]">{family.label}</h4>
                <ul className="mt-[var(--s1)] divide-y divide-[var(--filet)]">
                  {family.items.map((item) => (
                    <QtyRow
                      key={item.id}
                      item={item}
                      lexicon={lexicon}
                      onChange={(value) =>
                        patch({ boissons: { ...draft.boissons, [item.id]: value } })
                      }
                    />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <aside className="lg:sticky lg:top-[84px]">
        <div className="card p-[var(--s4)]">
          <h3 className="font-titre text-[1.1rem]">Votre commande</h3>
          <div className="mt-[var(--s3)]">
            <MenuRecap menu={menu} emptyText="Choisissez un montant ou un article pour commencer." />
          </div>
          <button
            type="button"
            className="btn btn-primary mt-[var(--s4)] w-full"
            disabled={!menu.lines.length}
            onClick={() => setOpen(true)}
          >
            Vérifier ma commande
          </button>
          <p className="aide mt-[var(--s2)]">
            Le prix est recalculé par la plateforme avant l'enregistrement de la commande.
          </p>
        </div>
      </aside>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-[var(--filet)] bg-[var(--surface)]">
          <DialogHeader>
            <DialogTitle className="font-titre text-[1.2rem]">Récapitulatif</DialogTitle>
            <DialogDescription className="text-[0.9rem] text-[var(--gris)]">
              Vérifiez votre composition avant de l'ajouter au panier. Vous pourrez encore la
              modifier.
            </DialogDescription>
          </DialogHeader>
          <MenuRecap menu={menu} />
          <div className="flex flex-col gap-[var(--s2)] sm:flex-row">
            <button type="button" className="btn btn-primary flex-1" onClick={confirm}>
              Ajouter au panier
            </button>
            <button type="button" className="btn btn-outline flex-1" onClick={() => setOpen(false)}>
              Modifier
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}