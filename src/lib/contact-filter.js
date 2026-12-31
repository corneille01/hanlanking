const UNITS = "zero un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize".split(" ");
const TENS = { vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60 };
const unit = (word) => (word === "une" ? 1 : UNITS.indexOf(word));

/** « quatre-vingt-dix-sept » → « 97 » : un numéro dicté se lit comme un numéro écrit. */
function spokenToDigits(text) {
  const words = text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().split(/[\s,-]+/);
  const out = [];
  for (let i = 0; i < words.length; i += 1) {
    let value = null;
    if (words[i] === "quatre" && /^vingts?$/.test(words[i + 1])) [value, i] = [80, i + 1];
    else if (words[i] in TENS) value = TENS[words[i]];
    if (value !== null) {
      const next = words[i + 1] === "et" ? i + 2 : i + 1;
      let extra = unit(words[next]);
      if (extra === 10 && unit(words[next + 1]) >= 7 && unit(words[next + 1]) <= 9) {
        extra = 10 + unit(words[next + 1]);
        i = next + 1;
      } else if (extra > 0) i = next;
      out.push(value + Math.max(0, extra));
    } else if (words[i] === "dix" && unit(words[i + 1]) >= 7 && unit(words[i + 1]) <= 9) {
      out.push(10 + unit(words[++i]));
    } else out.push(unit(words[i]) >= 0 ? unit(words[i]) : words[i]);
  }
  return out.join(" ");
}

/** Repère un numéro de téléphone (8 chiffres ou plus, même espacés ou écrits en lettres). */
const DIGITS = /\d(?:[\s.\-_()]*\d){7,}/;
export const hasPhone = (text) => {
  const raw = String(text || "");
  return DIGITS.test(raw) || DIGITS.test(spokenToDigits(raw));
};
export const NO_PHONE = "Les numéros de téléphone ne sont pas autorisés. Échangez par la messagerie HANLAN.";
