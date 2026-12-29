import { existsSync } from "node:fs";

// Résout l'alias « @/ » et remplace l'environnement Base44 par un bouchon.
export async function resolve(specifier, context, next) {
  if (specifier === "base44:runtime") {
    return { url: "data:text/javascript,export const secrets={get:()=>''}", shortCircuit: true };
  }
  if (specifier.startsWith("@/")) {
    const base = new URL(`../src/${specifier.slice(2)}`, import.meta.url);
    for (const suffix of ["", ".js", ".jsx"]) {
      const url = new URL(base.href + suffix);
      if (existsSync(url)) return { url: url.href, shortCircuit: true };
    }
  }
  return next(specifier, context);
}
