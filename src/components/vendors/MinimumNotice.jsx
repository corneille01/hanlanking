import { formatXof } from "@/lib/format";

/**
 * Règle du montant minimum : le client choisit librement ses articles, seule
 * la somme des articles retenus doit atteindre le minimum du professionnel.
 */
export function MinimumNotice({ minimum, subtotal = 0 }) {
  if (!minimum || minimum <= 0) return null;

  const reached = subtotal >= minimum;
  const remaining = Math.max(0, minimum - subtotal);

  return (
    <div className="note-minimum mt-[var(--s3)] p-[var(--s3)]" data-reached={reached ? "true" : "false"}>
      <p className="text-[0.85rem] font-bold">Minimum de commande : {formatXof(minimum)}</p>
      <p className="mt-[var(--s1)] text-[0.85rem]">Votre panier : {formatXof(subtotal)}</p>
      <p
        className={`mt-[var(--s1)] text-[0.85rem] font-bold ${
          reached ? "text-[var(--piment)]" : "text-[var(--erreur)]"
        }`}
      >
        {reached
          ? "Minimum de commande atteint. Vous pouvez continuer."
          : `Ajoutez encore ${formatXof(remaining)} pour pouvoir commander.`}
      </p>
    </div>
  );
}