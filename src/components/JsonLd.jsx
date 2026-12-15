import { useEffect } from "react";

/**
 * Données structurées (Schema.org).
 * Le bloc est ajouté au <head> après le rendu : React 19 déplace les balises
 * <script> rencontrées dans l'arbre, ce qui provoque une erreur d'hydratation
 * quand elles sont rendues côté serveur.
 */
export function JsonLd({ json }) {
  useEffect(() => {
    if (!json) return undefined;
    const element = document.createElement("script");
    element.type = "application/ld+json";
    element.textContent = json;
    document.head.appendChild(element);
    return () => element.remove();
  }, [json]);

  return null;
}