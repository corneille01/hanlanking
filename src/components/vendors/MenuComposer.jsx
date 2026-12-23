import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Image } from "@/components/ui/image";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCart } from "@/lib/CartContext";
import { formatXof } from "@/lib/format";
import {
  DRINK_FAMILIES,
  PART,
  PART_LABELS,
  PLAT_PARTS,
  buildMenu,
  emptyDraft,
  minAmountOf,
  toInt,
} from "@/lib/menu";
import { TermHint } from "@/components/TermHint";
import { AmountRow } from "@/components/vendors/AmountRow";
import { GarnishRow } from "@/components/vendors/GarnishRow";
import { QtyRow } from "@/components/vendors/QtyRow";
import { MenuRecap } from "@/components/vendors/MenuRecap";
import { MenuCategoryTabs } from "@/components/vendors/MenuCategoryTabs";
import { DrinkFamilyTabs } from "@/components/vendors/DrinkFamilyTabs";
import { MinimumNotice } from "@/components/vendors/MinimumNotice";
import { FloatingCartBar } from "@/components/vendors/FloatingCartBar";
import { UnavailableProducts } from "@/components/vendors/UnavailableProducts";

const MAX_TRANCHES = 8;

/**
 * Carte commerciale du professionnel : une catégorie à la fois, un panier
 * toujours visible, et la règle du minimum appliquée au total des articles
 * réellement choisis (jamais à l'ensemble de la carte).
 */
export function MenuComposer({ vendor, products, lexicon = [], focusPart }) {
  const navigate = useNavigate();
  const { cart, setMenu } = useCart();
  const [draft, setDraft] = useState(emptyDraft);
  const [touched, setTouched] = useState(false);
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [drinkFamily, setDrinkFamily] = useState(DRINK_FAMILIES[0].key);

  useEffect(() => {
    if (touched) return;
    if (cart.vendor && cart.vendor.id === vendor.id && cart.draft) setDraft(cart.draft);
  }, [cart, touched, vendor.id]);

  const available = products.filter((product) => product.is_available !== false);
  const platOf = (part) => available.find((product) => product.menu_part === part);

  const sections = [];
  for (const part of PLAT_PARTS) {
    const product = platOf(part);
    if (product) sections.push({ key: part, label: product.name || PART_LABELS[part] });
  }
  if (available.some((product) => product.menu_part === PART.GARNITURE)) {
    sections.push({ key: PART.GARNITURE, label: PART_LABELS.garniture });
  }
  if (available.some((product) => product.menu_part === PART.ACCOMPAGNEMENT)) {
    sections.push({ key: PART.ACCOMPAGNEMENT, label: PART_LABELS.accompagnement });
  }
  if (available.some((product) => product.menu_part === PART.BOISSON)) {
    sections.push({ key: PART.BOISSON, label: PART_LABELS.boisson });
  }

  const initialKey = sections.some((section) => section.key === focusPart)
    ? focusPart
    : sections[0]?.key;
  const [active, setActive] = useState(initialKey);

  const menu = useMemo(() => buildMenu(products, draft), [products, draft]);

  if (!sections.length) {
    return (
      <p className="border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
        La carte de ce professionnel n'est pas encore publiée.
      </p>
    );
  }

  const current = sections.find((section) => section.key === active) || sections[0];
  const minimum = vendor.min_order_xof || 0;

  const patch = (next) => {
    setTouched(true);
    setHidden(false);
    setDraft((currentDraft) => ({ ...currentDraft, ...next }));
  };

  const drinkGroups = DRINK_FAMILIES.map((family) => ({
    ...family,
    items: menu.boissons.filter((item) => (item.drink_family || "autre") === family.key),
  })).filter((family) => family.items.length);

  const currentFamily = drinkGroups.find((family) => family.key === drinkFamily) || drinkGroups[0];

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

  const renderSection = () => {
    if (PLAT_PARTS.includes(current.key)) {
      const product = platOf(current.key);
      if (!product) return null;
      const step = Math.max(1, toInt(product.amount_step_xof) || 100);
      return (
        <div className="mt-[var(--s3)] grid gap-[var(--s4)] sm:grid-cols-[170px_1fr] sm:items-start">
          <div className="aspect-[4/3] overflow-hidden bg-[var(--cendre-2)] sm:aspect-square">
            <Image
              src={product.image_url}
              alt={product.image_alt || product.name}
              fittingType="fill"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <h4 className="font-titre text-[1.05rem]">
              <TermHint label={product.name || PART_LABELS[current.key]} lexicon={lexicon} />
            </h4>
            {product.description ? (
              <p className="justifie mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
                {product.description}
              </p>
            ) : null}
            <p className="aide mt-[var(--s2)]">
              À partir de {formatXof(minAmountOf(product))} · paliers de {formatXof(step)}
            </p>
            <div className="mt-[var(--s3)]">
              <AmountRow
                product={product}
                value={menu.amounts[current.key]}
                onChange={(value) =>
                  patch({ amounts: { ...draft.amounts, [current.key]: value } })
                }
              />
            </div>
          </div>
        </div>
      );
    }

    if (current.key === PART.GARNITURE) {
      return (
        <>
          <p className="aide mt-[var(--s2)]">
            Les garnitures de base sont incluses. Au-delà, chaque tranche de{" "}
            {menu.garnitures[0]?.supplement_step_grams || 5} g est facturée.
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
        </>
      );
    }

    if (current.key === PART.ACCOMPAGNEMENT) {
      return (
        <>
          <p className="aide mt-[var(--s2)]">
            Vendus à l'unité, aucun accompagnement n'est inclus dans le prix du menu. Prenez
            seulement ce que vous souhaitez.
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
        </>
      );
    }

    if (current.key === PART.BOISSON && currentFamily) {
      return (
        <>
          <DrinkFamilyTabs
            families={drinkGroups.map((family) => ({ key: family.key, label: family.label }))}
            active={currentFamily.key}
            onChange={setDrinkFamily}
          />
          <ul className="mt-[var(--s2)] max-h-[420px] divide-y divide-[var(--filet)] overflow-y-auto pr-[var(--s1)]">
            {currentFamily.items.map((item) => (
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
        </>
      );
    }

    return null;
  };

  return (
    <div className="grid gap-[var(--s5)] lg:grid-cols-[1.6fr_1fr] lg:items-start">
      <div className={menu.lines.length ? "pb-[104px] lg:pb-0" : ""}>
        <MenuCategoryTabs items={sections} active={current.key} onChange={setActive} />

        <section id={`carte-${current.key}`} className="scroll-mt-[84px] py-[var(--s4)]">
          <h3 className="font-titre text-[1.2rem]">{current.label}</h3>
          {renderSection()}
          <UnavailableProducts
            products={products.filter(
              (product) => product.menu_part === current.key && product.is_available === false,
            )}
          />
        </section>

        <p className="aide border-t border-[var(--filet)] pt-[var(--s3)]">
          <i className="fa-solid fa-circle-info mr-[var(--s2)]" aria-hidden="true" />
          Composez librement : vous pouvez ne choisir qu'un article, en retirer, ou en ajouter
          plusieurs. Seul le total des articles retenus compte.
        </p>
      </div>

      <aside className="hidden lg:sticky lg:top-[84px] lg:block">
        <div className="card p-[var(--s4)]">
          <h3 className="font-titre text-[1.1rem]">Votre commande</h3>
          <div className="mt-[var(--s3)]">
            <MenuRecap menu={menu} emptyText="Choisissez un montant ou un article pour commencer." />
          </div>
          <MinimumNotice minimum={minimum} subtotal={menu.subtotal_xof} />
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
              Vérifiez votre composition. Vous pouvez fermer cette fenêtre pour continuer sur la
              carte sans perdre vos articles.
            </DialogDescription>
          </DialogHeader>
          <MenuRecap menu={menu} />
          <MinimumNotice minimum={minimum} subtotal={menu.subtotal_xof} />
          <div className="flex flex-col gap-[var(--s2)] sm:flex-row">
            <button type="button" className="btn btn-primary flex-1" onClick={confirm}>
              Ajouter au panier
            </button>
            <button type="button" className="btn btn-outline flex-1" onClick={() => setOpen(false)}>
              Continuer
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {menu.lines.length && !hidden ? (
        <FloatingCartBar
          count={menu.itemCount}
          subtotal={menu.subtotal_xof}
          minimum={minimum}
          onView={() => setOpen(true)}
          onContinue={() => setHidden(true)}
        />
      ) : null}
    </div>
  );
}