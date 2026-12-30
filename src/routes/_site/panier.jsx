import { CheckoutSteps } from "@/components/order/CheckoutSteps";
import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { quote } from "@/lib/server-fns";
import { useCart } from "@/lib/CartContext";
import { formatXof } from "@/lib/format";
import { MenuRecap } from "@/components/vendors/MenuRecap";
import { MinimumNotice } from "@/components/vendors/MinimumNotice";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EmptyState } from "@/components/EmptyState";

export const Route = createFileRoute("/_site/panier")({
  head: () => ({
    meta: [
      { title: "Votre panier — HANLAN BÉNIN" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { cart, clear } = useCart();
  const fetchQuote = useServerFn(quote);
  const [state, setState] = useState({ loading: false, menu: null, vendor: null, error: "" });

  useEffect(() => {
    if (!cart.vendor) {
      setState({ loading: false, menu: null, vendor: null, error: "" });
      return undefined;
    }
    let active = true;
    setState((current) => ({ ...current, loading: true, error: "" }));
    fetchQuote({ data: { vendor_id: cart.vendor.id, draft: cart.draft } })
      .then((result) => {
        if (!active) return;
        setState({ loading: false, menu: result.menu, vendor: result.vendor, error: "" });
      })
      .catch((caught) => {
        if (!active) return;
        setState({
          loading: false,
          menu: null,
          vendor: null,
          error: caught?.message || "Le panier n'a pas pu être vérifié.",
        });
      });
    return () => {
      active = false;
    };
  }, [cart.vendor, cart.draft, fetchQuote]);

  if (!cart.vendor) {
    return (
      <div className="u-container py-[var(--s6)]">
        <Breadcrumbs items={[{ label: "Panier" }]} />
        <CheckoutSteps current={1} />
        <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.8rem,4vw,2.4rem)]">Votre panier</h1>
        <div className="mt-[var(--s5)]">
          <EmptyState
            title="Votre panier est vide"
            text="Choisissez un professionnel, composez votre carte puis ajoutez-la au panier."
            action={
              <Link to="/vendeurs" className="btn btn-primary">
                Trouver un professionnel
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const subtotal = state.menu?.subtotal_xof || 0;
  const minimum = state.vendor?.min_order_xof || 0;
  const blocked = !state.menu || !state.menu.lines.length || subtotal < minimum;

  return (
    <div className="u-container py-[var(--s6)]">
      <Breadcrumbs items={[{ label: "Panier" }]} />
      <CheckoutSteps current={1} />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.8rem,4vw,2.4rem)]">Votre panier</h1>
      <p className="mt-[var(--s2)] text-[var(--gris)]">
        Commande chez{" "}
        <strong className="text-[var(--charbon)]">{state.vendor?.name || cart.vendor.name}</strong>.
        Un panier correspond à un seul professionnel.
      </p>

      <div className="mt-[var(--s5)] grid gap-[var(--s5)] lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <section className="card p-[var(--s4)]">
          <h2 className="font-titre text-[1.15rem]">Votre composition</h2>
          <div className="mt-[var(--s3)]">
            {state.error ? (
              <p className="border border-[var(--erreur)] p-[var(--s3)] text-[0.9rem] text-[var(--erreur)]">
                <i className="fa-solid fa-circle-exclamation mr-[var(--s2)]" aria-hidden="true" />
                {state.error}
              </p>
            ) : state.loading || !state.menu ? (
              <p className="text-[0.9rem] text-[var(--gris)]">
                <i className="fa-solid fa-spinner fa-spin mr-[var(--s2)]" aria-hidden="true" />
                Vérification des prix…
              </p>
            ) : (
              <MenuRecap menu={state.menu} />
            )}
          </div>

          <div className="mt-[var(--s4)] flex flex-wrap gap-[var(--s2)]">
            <Link
              to="/vendeurs/$slug"
              params={{ slug: cart.vendor.slug }}
              className="btn btn-outline text-[0.9rem]"
            >
              <i className="fa-solid fa-pen" aria-hidden="true" />
              Modifier ma composition
            </Link>
            <button type="button" className="btn btn-quiet text-[0.9rem]" onClick={clear}>
              Vider le panier
            </button>
          </div>
        </section>

        <aside className="card p-[var(--s5)]">
          <h2 className="font-titre text-[1.2rem]">Récapitulatif</h2>
          <dl className="mt-[var(--s3)] space-y-[var(--s2)] text-[0.95rem]">
            <div className="flex justify-between">
              <dt className="text-[var(--gris)]">Sous-total</dt>
              <dd className="font-bold">
                {state.menu ? formatXof(state.menu.subtotal_xof) : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-[var(--s3)]">
              <dt className="text-[var(--gris)]">Livraison</dt>
              <dd className="text-right text-[var(--gris)]">
                Par votre propre livreur, sans frais prélevés par la plateforme
              </dd>
            </div>
          </dl>
          <MinimumNotice minimum={minimum} subtotal={subtotal} />
          <p className="aide mt-[var(--s3)]">
            Les prix affichés sont recalculés par la plateforme avant toute commande.
          </p>
          <Link
            to="/commande"
            className={`btn btn-primary mt-[var(--s4)] w-full ${
              blocked ? "pointer-events-none opacity-50" : ""
            }`}
            aria-disabled={blocked}
          >
            Continuer la commande
          </Link>
          {minimum > 0 && subtotal < minimum && state.menu ? (
            <p className="aide mt-[var(--s2)]">
              Le minimum de commande doit être atteint avant de passer à la validation.
            </p>
          ) : null}
        </aside>
      </div>
    </div>
  );
}