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
import { DrinkFamilyTabs } from "@/components/vendors/DrinkFamilyTabs";
import { MinimumNotice } from "@/components/vendors/MinimumNotice";
import { FloatingCartBar } from "@/components/vendors/FloatingCartBar";
import { UnavailableProducts } from "@/components/vendors/UnavailableProducts";
import { VoiceOrder } from "@/components/vendors/VoiceOrder";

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
 * Carte unique du professionnel : toutes les parties sont présentées à la
 * suite. Seule la section des boissons regroupe ses familles horizontalement,
 * avec un contenu défilant pour économiser l'espace.
 * Le prix affiché vient du même moteur que celui utilisé par le serveur.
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

  const menu = useMemo(() => buildMenu(products, draft), [products, draft]);

  // Le parcours « Commander » ouvre la carte sur la catégorie choisie.
  useEffect(() => {
    if (!focusPart) return;
    const target = document.getElementById(`carte-${focusPart}`);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [focusPart]);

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

  const minimum = vendor.min_order_xof || 0;
  const unavailable = products.filter((product) => product.is_available === false);

  const drinkGroups = DRINK_FAMILIES.map((family) => ({
    ...family,
    items: menu.boissons.filter((item) => (item.drink_family || "autre") === family.key),
  })).filter((family) => family.items.length);

  const currentFamily =
    drinkGroups.find((family) => family.key === drinkFamily) || drinkGroups[0];

  const patch = (next) => {
    setTouched(true);
    setHidden(false);
    setDraft((currentDraft) => ({ ...currentDraft, ...next }));
  };

  // Consigne dictée : montant d'une portion ou quantité d'un article.
  const applyVoice = (command) => {
    if (command.kind === "amount") {
      patch({ amounts: { ...draft.amounts, [command.part]: command.value } });
      return;
    }
    if (command.kind === "qty") {
      patch({ [command.pool]: { ...draft[command.pool], [command.id]: command.value } });
    }
  };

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
    <div className="grid min-w-0 gap-[var(--s5)] lg:grid-cols-[1.6fr_1fr] lg:items-start">
      <div className="min-w-0">
        <VoiceOrder products={available} onCommand={applyVoice} />
        {PLAT_PARTS.map((part) => {
          const product = platOf(part);
          if (!product) return null;
          step += 1;
          const stepValue = Math.max(1, toInt(product.amount_step_xof) || 100);
          return (
            <div
              key={part}
              id={`carte-${part}`}
              className="scroll-mt-[84px] border-t border-[var(--filet)] py-[var(--s4)] first:border-t-0 first:pt-0"
            >
              <SectionTitle step={step}>
                <TermHint label={product.name || PART_LABELS[part]} lexicon={lexicon} />
              </SectionTitle>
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
                  {product.description ? (
                    <p className="justifie text-[0.9rem] text-[var(--gris)]">
                      {product.description}
                    </p>
                  ) : null}
                  <p className="aide mt-[var(--s2)]">
                    À partir de {formatXof(minAmountOf(product))} · paliers de{" "}
                    {formatXof(stepValue)}
                  </p>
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
              </div>
            </div>
          );
        })}

        {menu.garnitures.length ? (
          <div
            id="carte-garniture"
            className="scroll-mt-[84px] border-t border-[var(--filet)] py-[var(--s4)]"
          >
            <SectionTitle step={++step}>{PART_LABELS.garniture}</SectionTitle>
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
          </div>
        ) : null}

        {menu.accompagnements.length ? (
          <div
            id="carte-accompagnement"
            className="scroll-mt-[84px] border-t border-[var(--filet)] py-[var(--s4)]"
          >
            <SectionTitle step={++step}>{PART_LABELS.accompagnement}</SectionTitle>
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
          </div>
        ) : null}

        {menu.boissons.length && currentFamily ? (
          <div
            id="carte-boisson"
            className="scroll-mt-[84px] border-t border-[var(--filet)] py-[var(--s4)]"
          >
            <SectionTitle step={++step}>{PART_LABELS.boisson}</SectionTitle>
            <DrinkFamilyTabs
              families={drinkGroups.map((family) => ({ key: family.key, label: family.label }))}
              active={currentFamily.key}
              onChange={setDrinkFamily}
            />
            <ul className="mt-[var(--s2)] max-h-[320px] divide-y divide-[var(--filet)] overflow-y-auto pr-[var(--s1)]">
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
          </div>
        ) : null}

        {unavailable.length ? (
          <div className="border-t border-[var(--filet)] py-[var(--s4)]">
            <h3 className="font-titre text-[1.05rem] text-[var(--gris)]">
              Indisponibles aujourd'hui
            </h3>
            <UnavailableProducts products={unavailable} />
          </div>
        ) : null}

        <p className="aide border-t border-[var(--filet)] pt-[var(--s3)]">
          <i className="fa-solid fa-circle-info mr-[var(--s2)]" aria-hidden="true" />
          Composez librement : vous pouvez ne choisir qu'un article, en retirer, ou en ajouter
          plusieurs. Seul le total des articles retenus compte.
        </p>
      </div>

      <aside className="hidden min-w-0 lg:sticky lg:top-[84px] lg:block">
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
          <button
            type="button"
            className="btn btn-primary w-full"
            disabled={!menu.lines.length}
            onClick={confirm}
          >
            Ajouter au panier
          </button>
        </DialogContent>
      </Dialog>

      {!hidden ? (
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