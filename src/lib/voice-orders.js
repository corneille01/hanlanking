import { normalize } from "@/lib/format";

/* Analyse des phrases dictées pour composer une commande à la voix. */

const UNITS = {
  zero: 0,
  un: 1,
  une: 1,
  deux: 2,
  trois: 3,
  quatre: 4,
  cinq: 5,
  six: 6,
  sept: 7,
  huit: 8,
  neuf: 9,
  dix: 10,
  onze: 11,
  douze: 12,
  treize: 13,
  quatorze: 14,
  quinze: 15,
  seize: 16,
  dixsept: 17,
  dixhuit: 18,
  dixneuf: 19,
  vingt: 20,
};

const PART_WORDS = {
  hanlan: ["hanlan"],
  kpete: ["kpete", "kpet"],
  kpetessin: ["kpetessin", "sauce"],
  garniture: ["garniture"],
  accompagnement: ["accompagnement", "accompagnements"],
  boisson: ["boisson", "boissons", "a boire"],
};

const PLAT_PARTS = ["hanlan", "kpete", "kpetessin"];

function extractNumber(clean) {
  const digits = clean.match(/\d{1,6}/);
  if (digits) return Number(digits[0]);
  for (const [word, value] of Object.entries(UNITS)) {
    if (new RegExp(`\\b${word}\\b`).test(clean)) return value;
  }
  return null;
}

function findProduct(clean, products) {
  const byName = products.find((product) => {
    const name = normalize(product.name || "");
    return name.length >= 4 && clean.includes(name);
  });
  if (byName) return byName;

  const part = Object.keys(PART_WORDS).find((key) =>
    PART_WORDS[key].some((word) => clean.includes(word)),
  );
  if (!part) return null;
  return products.find((product) => product.menu_part === part) || null;
}

/** Renvoie une intention applicable à la carte, ou null si la phrase n'est pas comprise. */
export function parseVoiceCommand(text, products) {
  const clean = normalize(text || "");
  if (!clean) return null;

  if (/(recapitulatif|resume|total|combien)/.test(clean)) return { intent: "recap" };
  if (/(vider|recommencer|effacer|annuler tout)/.test(clean)) return { intent: "reset" };
  if (/(annule|corrige|erreur|retire)/.test(clean)) return { intent: "undo" };
  if (/(panier|valide|recap)/.test(clean)) return { intent: "cart" };

  const product = findProduct(clean, products);
  if (!product) return null;

  const number = extractNumber(clean);

  if (PLAT_PARTS.includes(product.menu_part)) {
    if (number == null) return null;
    // Un petit nombre est lu comme un nombre de paliers de 100 FCFA.
    const amount = number < 50 ? number * 100 : number;
    return { intent: "amount", product, amount };
  }

  return { intent: "qty", product, qty: number == null ? 1 : Math.max(1, number) };
}

export const VOICE_EXAMPLES = [
  "ajoute cinq cents francs de hanlan",
  "deux coco",
  "récapitulatif",
  "annuler",
  "vider",
];