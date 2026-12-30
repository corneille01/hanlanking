/** Repère un numéro de téléphone glissé dans un texte (8 chiffres ou plus, même espacés). */
export const hasPhone = (text) => /\d(?:[\s.\-_()]*\d){7,}/.test(String(text || ""));
export const NO_PHONE = "Les numéros de téléphone ne sont pas autorisés. Échangez par la messagerie HANLAN.";
