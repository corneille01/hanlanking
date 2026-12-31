/** Détection des numéros de téléphone dans les textes saisis et les vocaux. */
export const PHONE_REFUSAL =
  "Les numéros de téléphone ne sont pas autorisés : les échanges passent par la messagerie HANLAN.";

const WORD =
  "(?:z[ée]ro|une?|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingts?|trente|quarante|cinquante|soixante)";
// Au moins six nombres dictés à la suite (« zéro un, quatre-vingt-dix-sept… »).
const SPOKEN = new RegExp(`(?<![\\p{L}])${WORD}(?:(?:[\\s.,-]|et(?![\\p{L}]))+${WORD}(?![\\p{L}])){5,}`, "iu");

export function containsPhone(text) {
  const value = String(text || "").normalize("NFKC");
  if (SPOKEN.test(value)) return true;
  // Suites de chiffres, même découpées par des espaces, points ou tirets.
  for (const [run] of value.matchAll(/\+?\d(?:[\s._\-/()*]{0,3}\d)+/g)) {
    const digits = run.replace(/\D/g, "");
    if (digits.length < 8) continue;
    if (run.startsWith("+") || digits.startsWith("00")) return true;
    // Bénin : 01 + 8 chiffres, ou l'ancien format à 8 chiffres.
    if (/01\d{8}/.test(digits)) return true;
    if (/^(229)?[4569]\d{7}/.test(digits) || /[4569]\d{7}$/.test(digits)) return true;
  }
  return false;
}

export function assertNoPhone(...texts) {
  if (texts.some(containsPhone)) {
    throw Object.assign(new Error(PHONE_REFUSAL), { status: 422 });
  }
}
