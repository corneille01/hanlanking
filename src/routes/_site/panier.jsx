import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Image } from "@/components/ui/image";
import { useCart } from "@/lib/CartContext";
import { quote } from "@/lib/server-fns";
import { describeOption, formatXof } from "@/lib/format";
import { EmptyState } from "@/components/EmptyState";

export const Route = createFileRoute("/_site/panier")({
  head: () => ({ meta: [{ title: "Mon panier — HANLAN BÉNIN" }] }),
  component: CartPage,
});

function CartPage() {
  const { cart, itemsPayload, setQty, removeItem, clear } = useCart();
  const fetchQuote = useServerFn(quote);
  const [serverQuote, setServerQuote] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!cart.vendor || !itemsPayload.length) {
      setServerQuote(null);
      return () => {
        active = false;
      };
    }
    fetchQuote({ data: { vendor_id: cart.vendor.id, items: itemsPayload } })
      .then((result) => {
        if (active) {
          setServerQuote(result);
          setError("");
        }
      })
      .catch((caught) => {
        if (active) setError(caught?.message || "Le panier n'a pas pu être vérifié.");
      });
    return () => {
      active = false;
    };
  }, [cart.vendor, itemsPayload, fetchQuote]);

  if (!cart.lines.length) {
    return (
      <div className="u-container py-[var(--s7)]">
        <h1 className="font-titre text-[clamp(1.8rem,4vw,2.4rem)]">Votre panier</h1>
        <div className="mt-[var(--s5)]">
          <EmptyState
            title="Votre panier est vide"
            text="Choisissez d'abord comment recevoir votre commande, puis composez votre portion chez un professionnel."
            action={
              <Link to="/vendeurs" className="btn btn-primary">
                Parcourir l'annuaire
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const subtotal = serverQuote?.subtotal_xof ?? 0;

  return (
    <div className="u-container py-[var(--s6)]">
      <h1 className="font-titre text-[clamp(1.8rem,4vw,2.4rem)]">Votre panier</h1>
      <p className="mt-[var(--s2)] text-[var(--gris)]">
        Commande chez <strong className="text-[var(--charbon)]">{cart.vendor.name}</strong>. Un panier
        correspond à un seul professionnel.
      </p>

      <div className="mt-[var(--s5)] grid gap-[var(--s5)] lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <ul className="divide-y divide-[var(--filet)] border-y border-[var(--filet)]">
          {cart.lines.map((line) => (
            <li key={line.key} className="flex gap-[var(--s4)] py-[var(--s4)]">
              <div className="h-[84px] w-[84px] shrink-0 overflow-hidden bg-[var(--cendre-2)]">
                <Image
                  src={line.image_url}
                  alt={line.name}
                  fittingType="fill"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex-1">
                <h2 className="font-titre text-[1.05rem]">{line.name}</h2>
                {line.options.length ? (
                  <p className="mt-[var(--s1)] text-[0.85rem] text-[var(--gris)]">
                    {line.options.map(describeOption).join(" — ")}
                  </p>
                ) : null}
                <p className="mt-[var(--s1)] text-[0.9rem] font-bold">
                  {formatXof(line.unit_price_xof)}
                </p>
                <div className="mt-[var(--s2)] flex items-center gap-[var(--s2)]">
                  <button
                    type="button"
                    className="btn btn-outline h-[40px] w-[40px] px-0"
                    onClick={() => setQty(line.key, line.qty - 1)}
                    aria-label={`Diminuer la quantité de ${line.name}`}
                  >
                    <i className="fa-solid fa-minus" aria-hidden="true" />
                  </button>
                  <span className="min-w-[2ch] text-center font-bold">{line.qty}</span>
                  <button
                    type="button"
                    className="btn btn-outline h-[40px] w-[40px] px-0"
                    onClick={() => setQty(line.key, line.qty + 1)}
                    aria-label={`Augmenter la quantité de ${line.name}`}
                  >
                    <i className="fa-solid fa-plus" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-quiet ml-auto text-[0.85rem]"
                    onClick={() => removeItem(line.key)}
                  >
                    Retirer
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="card p-[var(--s5)]">
          <h2 className="font-titre text-[1.2rem]">Récapitulatif</h2>
          {error ? (
            <p className="mt-[var(--s3)] border border-[var(--erreur)] p-[var(--s3)] text-[0.9rem] text-[var(--erreur)]">
              <i className="fa-solid fa-circle-exclamation mr-[var(--s2)]" aria-hidden="true" />
              {error}
            </p>
          ) : null}
          <dl className="mt-[var(--s3)] space-y-[var(--s2)] text-[0.95rem]">
            <div className="flex justify-between">
              <dt className="text-[var(--gris)]">Sous-total</dt>
              <dd className="font-bold">
                {serverQuote ? formatXof(subtotal) : "Vérification…"}
              </dd>
            </div>
            <div className="flex justify-between gap-[var(--s3)]">
              <dt className="text-[var(--gris)]">Livraison</dt>
              <dd className="text-right text-[var(--gris)]">
                Par votre propre livreur, sans frais prélevés par la plateforme
              </dd>
            </div>
          </dl>
          <p className="aide mt-[var(--s3)]">
            Les prix affichés sont recalculés par la plateforme avant toute commande.
          </p>
          <Link to="/commande" className="btn btn-primary mt-[var(--s4)] w-full">
            Continuer la commande
          </Link>
          <button type="button" className="btn btn-quiet mt-[var(--s2)] w-full text-[0.9rem]" onClick={clear}>
            Vider le panier
          </button>
        </aside>
      </div>
    </div>
  );
}