import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCart } from "@/lib/CartContext";
import { createOrder } from "@/lib/server-fns";
import { describeOption, formatXof } from "@/lib/format";
import { EmptyState } from "@/components/EmptyState";

export const Route = createFileRoute("/_site/commande")({
  head: () => ({ meta: [{ title: "Valider ma commande — HANLAN BÉNIN" }] }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { cart, itemsPayload, clear } = useCart();
  const submitOrder = useServerFn(createOrder);
  const navigate = useNavigate();
  const [mode, setMode] = useState("retrait");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  if (!cart.lines.length) {
    return (
      <div className="u-container py-[var(--s7)]">
        <EmptyState
          title="Aucun article à commander"
          text="Votre panier est vide. Choisissez un professionnel et composez votre portion."
          action={
            <Link to="/vendeurs" className="btn btn-primary">
              Parcourir l'annuaire
            </Link>
          }
        />
      </div>
    );
  }

  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const result = await submitOrder({
        data: {
          vendor_id: cart.vendor.id,
          mode,
          customer_name: String(form.get("customer_name")),
          customer_phone: String(form.get("customer_phone")),
          customer_note: String(form.get("customer_note") || ""),
          pickup_contact: String(form.get("pickup_contact") || ""),
          delivery_quartier: String(form.get("delivery_quartier") || ""),
          delivery_landmark: String(form.get("delivery_landmark") || ""),
          courier_name: String(form.get("courier_name") || ""),
          courier_phone: String(form.get("courier_phone") || ""),
          scheduled_for: String(form.get("scheduled_for") || ""),
          items: itemsPayload,
        },
      });
      clear();
      navigate({
        to: "/commandes/$orderId",
        params: { orderId: result.id },
        search: { code: result.access_code },
      });
    } catch (caught) {
      setError(caught?.message || "La commande n'a pas pu être enregistrée.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="u-container py-[var(--s6)]">
      <h1 className="font-titre text-[clamp(1.8rem,4vw,2.4rem)]">Valider ma commande</h1>
      <p className="mt-[var(--s2)] text-[var(--gris)]">
        Chez <strong className="text-[var(--charbon)]">{cart.vendor.name}</strong>. Le paiement se fait
        au retrait ou à la livraison : aucun paiement en ligne n'est demandé.
      </p>

      <form onSubmit={submit} className="mt-[var(--s5)] grid gap-[var(--s5)] lg:grid-cols-[1.5fr_1fr] lg:items-start">
        <div className="space-y-[var(--s5)]">
          <fieldset className="card p-[var(--s4)]">
            <legend className="label px-[var(--s2)]">Comment souhaitez-vous recevoir votre commande ?</legend>
            <div className="mt-[var(--s2)] grid gap-[var(--s2)] sm:grid-cols-2">
              {[
                { value: "retrait", label: "Retirer chez le professionnel", icon: "fa-store" },
                { value: "livraison", label: "Envoyer mon livreur", icon: "fa-truck" },
              ].map((option) => (
                <label
                  key={option.value}
                  className="flex min-h-[var(--cible-min)] cursor-pointer items-center gap-[var(--s3)] border p-[var(--s3)]"
                  style={{
                    borderColor: mode === option.value ? "var(--kpete)" : "var(--filet)",
                    background: mode === option.value ? "var(--cendre-2)" : "transparent",
                  }}
                >
                  <input
                    type="radio"
                    name="mode"
                    value={option.value}
                    checked={mode === option.value}
                    onChange={() => setMode(option.value)}
                    className="h-[20px] w-[20px]"
                  />
                  <i className={`fa-solid ${option.icon}`} aria-hidden="true" />
                  <span className="font-semibold">{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="card space-y-[var(--s4)] p-[var(--s4)]">
            <div>
              <label className="label" htmlFor="customer_name">
                Nom du client
              </label>
              <input id="customer_name" name="customer_name" className="field" required maxLength={80} />
            </div>
            <div>
              <label className="label" htmlFor="customer_phone">
                Téléphone
              </label>
              <input
                id="customer_phone"
                name="customer_phone"
                type="tel"
                className="field"
                required
                minLength={6}
                maxLength={30}
                placeholder="+229 …"
              />
              <p className="aide mt-[var(--s2)]">
                Utilisé uniquement pour vous joindre au sujet de cette commande.
              </p>
            </div>

            {mode === "retrait" ? (
              <>
                <div>
                  <label className="label" htmlFor="pickup_contact">
                    Personne qui retire (facultatif)
                  </label>
                  <input
                    id="pickup_contact"
                    name="pickup_contact"
                    className="field"
                    maxLength={80}
                    placeholder="Si un proche vient à votre place"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="scheduled_for">
                    Créneau souhaité
                  </label>
                  <input
                    id="scheduled_for"
                    name="scheduled_for"
                    className="field"
                    maxLength={80}
                    placeholder="Ex. aujourd'hui vers 19 h"
                  />
                </div>
              </>
            ) : (
              <>
                <p className="border border-[var(--filet)] p-[var(--s3)] text-[0.9rem]">
                  <i className="fa-solid fa-truck mr-[var(--s2)]" aria-hidden="true" />
                  Vous envoyez votre propre livreur. Indiquez-le pour que le professionnel lui remette
                  la commande contre votre code de retrait.
                </p>
                <div>
                  <label className="label" htmlFor="courier_name">
                    Nom du livreur
                  </label>
                  <input
                    id="courier_name"
                    name="courier_name"
                    className="field"
                    required
                    maxLength={80}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="courier_phone">
                    Téléphone du livreur
                  </label>
                  <input
                    id="courier_phone"
                    name="courier_phone"
                    type="tel"
                    className="field"
                    required
                    minLength={6}
                    maxLength={30}
                    placeholder="+229 …"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="delivery_quartier">
                    Quartier de livraison
                  </label>
                  <input id="delivery_quartier" name="delivery_quartier" className="field" maxLength={80} />
                </div>
                <div>
                  <label className="label" htmlFor="delivery_landmark">
                    Repère d'accès
                  </label>
                  <input
                    id="delivery_landmark"
                    name="delivery_landmark"
                    className="field"
                    maxLength={160}
                    placeholder="Rue, portail, étage, appel avant arrivée"
                  />
                </div>
              </>
            )}

            <div>
              <label className="label" htmlFor="customer_note">
                Précision pour le professionnel (facultatif)
              </label>
              <textarea id="customer_note" name="customer_note" className="field" maxLength={400} />
            </div>
          </div>
        </div>

        <aside className="card p-[var(--s5)]">
          <h2 className="font-titre text-[1.2rem]">Votre commande</h2>
          <ul className="mt-[var(--s3)] space-y-[var(--s2)] text-[0.95rem]">
            {cart.lines.map((line) => (
              <li key={line.key} className="flex justify-between gap-[var(--s3)]">
                <span>
                  {line.qty} × {line.name}
                  {line.options.length ? (
                    <span className="block text-[0.8rem] text-[var(--gris)]">
                      {line.options.map(describeOption).join(" — ")}
                    </span>
                  ) : null}
                </span>
                <span className="whitespace-nowrap font-bold">
                  {formatXof(line.unit_price_xof * line.qty)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-[var(--s4)] flex justify-between border-t border-[var(--filet)] pt-[var(--s3)]">
            <span className="font-bold">Total à régler</span>
            <span className="font-bold">
              {formatXof(cart.lines.reduce((sum, line) => sum + line.unit_price_xof * line.qty, 0))}
            </span>
          </div>
          <p className="aide mt-[var(--s2)]">
            Paiement {mode === "retrait" ? "au retrait" : "à la livraison"}. Le montant définitif est
            recalculé et confirmé par la plateforme.
          </p>

          {error ? (
            <p className="mt-[var(--s3)] border border-[var(--erreur)] p-[var(--s3)] text-[0.9rem] text-[var(--erreur)]">
              <i className="fa-solid fa-circle-exclamation mr-[var(--s2)]" aria-hidden="true" />
              {error}
            </p>
          ) : null}

          <button type="submit" className="btn btn-primary mt-[var(--s4)] w-full" disabled={pending}>
            {pending ? "Enregistrement…" : "Confirmer la commande"}
          </button>
          <Link to="/panier" className="btn btn-quiet mt-[var(--s2)] w-full text-[0.9rem]">
            Revenir au panier
          </Link>
        </aside>
      </form>
    </div>
  );
}