/* ---------------------------------------------------------------------------
   Moteur de prix de la carte HANLAN.
   Source unique de vérité : ce module est utilisé par l'interface (aperçu
   immédiat) ET par le serveur (prix qui font foi). Aucune règle tarifaire ne
   doit exister ailleurs.
   --------------------------------------------------------------------------- */

export const PART = {
  HANLAN: "hanlan",
  KPETE: "kpete",
  KPETESSIN: "kpetessin",
  GARNITURE: "garniture",
  ACCOMPAGNEMENT: "accompagnement",
  BOISSON: "boisson",
};

export const PLAT_PARTS = [PART.HANLAN, PART.KPETE, PART.KPETESSIN];

export const PART_LABELS = {
  hanlan: "HANLAN grillée",
  kpete: "Kpètè",
  kpetessin: "Sauce de kpètè (kpètèssin)",
  garniture: "Garnitures",
  accompagnement: "Accompagnements",
  boisson: "Boissons",
};

export const DRINK_FAMILIES = [
  { key: "local", label: "Boissons locales et traditionnelles" },
  { key: "gazeuse", label: "Boissons gazeuses" },
  { key: "eau", label: "Eaux" },
  { key: "jus", label: "Jus et boissons naturelles" },
  { key: "autre", label: "Autres boissons" },
];

const MAX_TRANCHES = 8;
const MAX_QTY = 20;

export const toInt = (value) => {
  const number = Math.round(Number(value));
  return Number.isFinite(number) ? number : 0;
};

export const emptyDraft = () => ({
  amounts: {},
  garnitures: {},
  accompagnements: {},
  boissons: {},
});

export const emptyMenuDraft = emptyDraft;

/** Ramène un montant saisi dans les bornes du professionnel (minimum + palier). */
export function normalizeAmount(value, product) {
  const amount = toInt(value);
  if (amount <= 0) return 0;
  const step = Math.max(1, toInt(product?.amount_step_xof) || 100);
  const min = Math.max(0, toInt(product?.min_amount_xof) || toInt(product?.price_xof) || 0);
  const max = Math.max(min, toInt(product?.max_amount_xof) || 50000);
  return Math.min(Math.ceil(Math.max(amount, min) / step) * step, max);
}

export function minAmountOf(product) {
  return Math.max(0, toInt(product?.min_amount_xof) || toInt(product?.price_xof) || 0);
}

const sortByPosition = (list) =>
  [...list].sort((a, b) => (toInt(a.position) || 0) - (toInt(b.position) || 0));

/**
 * Compose la carte à partir des articles du professionnel et du brouillon
 * du client. Retourne les montants retenus, les lignes du récapitulatif et le
 * sous-total. Le même calcul tourne côté serveur avant tout enregistrement.
 */
export function buildMenu(products, draft = emptyDraft()) {
  const list = Array.isArray(products) ? products : [];
  const available = list.filter((product) => product.is_available !== false);
  const lines = [];
  let subtotal = 0;

  const push = (label, detail, amount) => {
    const value = toInt(amount);
    if (value <= 0) return;
    lines.push({ label, detail: detail || "", amount_xof: value });
    subtotal += value;
  };

  const amounts = {};
  const plats = {};
  for (const part of PLAT_PARTS) {
    const product = sortByPosition(available.filter((item) => item.menu_part === part))[0];
    if (!product) {
      amounts[part] = 0;
      plats[part] = null;
      continue;
    }
    const amount = normalizeAmount(draft?.amounts?.[part], product);
    amounts[part] = amount;
    plats[part] = product;
    push(product.name || PART_LABELS[part], "", amount);
  }

  const garnitures = sortByPosition(
    available.filter((item) => item.menu_part === PART.GARNITURE),
  ).map((product) => {
    const step = Math.max(1, toInt(product.supplement_step_grams) || 5);
    const tranches = Math.min(Math.max(toInt(draft?.garnitures?.[product.id]), 0), MAX_TRANCHES);
    const price = toInt(product.price_xof);
    const line = tranches * price;
    const included = Math.max(0, toInt(product.included_grams));
    const entry = {
      id: product.id,
      name: product.name,
      image_url: product.image_url || "",
      image_alt: product.image_alt || product.name,
      included_grams: included,
      supplement_step_grams: step,
      extra_tranches: tranches,
      extra_grams: tranches * step,
      price_xof: price,
      line_xof: line,
    };
    push(
      product.name,
      `${included} g inclus${entry.extra_grams ? ` + ${entry.extra_grams} g` : ""}`,
      line,
    );
    return entry;
  });

  const quantifiable = (part) =>
    sortByPosition(available.filter((item) => item.menu_part === part)).map((product) => {
      const qty = Math.min(Math.max(toInt(draft?.[part === PART.BOISSON ? "boissons" : "accompagnements"]?.[product.id]), 0), MAX_QTY);
      const price = toInt(product.price_xof);
      return {
        id: product.id,
        name: product.name,
        description: product.description || "",
        image_url: product.image_url || "",
        image_alt: product.image_alt || product.name,
        drink_family: product.drink_family || "autre",
        price_xof: price,
        qty,
        line_xof: qty * price,
      };
    });

  const accompagnements = quantifiable(PART.ACCOMPAGNEMENT);
  const boissons = quantifiable(PART.BOISSON);

  for (const item of accompagnements) push(item.name, item.qty ? `× ${item.qty}` : "", item.line_xof);
  for (const item of boissons) push(item.name, item.qty ? `× ${item.qty}` : "", item.line_xof);

  const itemCount =
    PLAT_PARTS.filter((part) => amounts[part] > 0).length +
    garnitures.filter((item) => item.extra_tranches > 0).length +
    accompagnements.reduce((sum, item) => sum + item.qty, 0) +
    boissons.reduce((sum, item) => sum + item.qty, 0);

  return {
    amounts,
    plats,
    garnitures,
    accompagnements,
    boissons,
    lines,
    itemCount,
    subtotal_xof: subtotal,
  };
}