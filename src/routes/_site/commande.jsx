import { GeoPicker } from "@/components/geo/GeoPicker";
import { CheckoutSteps, keepCart } from "@/components/order/CheckoutSteps";
import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { createOrder, quote } from "@/lib/server-fns";
import { useCart } from "@/lib/CartContext";
import { useAuth } from "@/lib/AuthContext";
import { formatXof } from "@/lib/format";
import { MenuRecap } from "@/components/vendors/MenuRecap";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EmptyState } from "@/components/EmptyState";
import { TermsDialog } from "@/components/legal/TermsDialog";
import { LEGAL_VERSION } from "@/lib/legal";

export const Route = createFileRoute("/_site/commande")({
  head: () => ({
    meta: [
      { title: "Valider ma commande — HANLAN BÉNIN" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { cart, clear } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const fetchQuote = useServerFn(quote);
  const submitOrder = useServerFn(createOrder);
  const [state, setState] = useState({ loading: false, menu: null, vendor: null, error: "" });
  const [mode, setMode] = useState("retrait");
  const [isGift, setIsGift] = useState(false);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState("");
  const [termsDoc, setTermsDoc] = useState("");
  const keyRef = useRef("");

  // Même clé pour toutes les tentatives de cette validation : le serveur
  // renvoie la commande déjà créée au lieu d'en ouvrir une deuxième.
  const idempotencyKey = () => {
    if (!keyRef.current) {
      keyRef.current =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `k-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }
    return keyRef.current;
  };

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
        setMode(result.vendor.offers_pickup ? "retrait" : "livraison");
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
        <Breadcrumbs items={[{ label: "Panier", to: "/panier" }, { label: "Commande" }]} />
        <CheckoutSteps current={2} />
        <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.8rem,4vw,2.4rem)]">
          Valider ma commande
        </h1>
        <div className="mt-[var(--s5)]">
          <EmptyState
            title="Aucune composition en cours"
            text="Choisissez un professionnel et composez votre carte avant de valider une commande."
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

  const vendor = state.vendor;

  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setFormError("");
    const text = (name) => String(form.get(name) || "").trim();
    try {
      const result = await submitOrder({
        data: {
          vendor_id: cart.vendor.id,
          mode,
          customer_name: text("customer_name"),
          customer_phone: text("customer_phone"),
          customer_note: text("customer_note"),
          pickup_contact: mode === "retrait" ? text("pickup_contact") : "",
          delivery_quartier:
            mode === "livraison"
              ? [text("quartier") || text("arrondissement"), text("commune")]
                  .filter(Boolean)
                  .join(", ")
                  .slice(0, 80)
              : "",
          delivery_landmark: mode === "livraison" ? text("delivery_landmark") : "",
          courier_name: mode === "livraison" ? text("courier_name") : "",
          courier_phone: mode === "livraison" ? text("courier_phone") : "",
          scheduled_for: text("scheduled_for"),
          coupon_code: text("coupon_code"),
          is_gift: isGift,
          recipient_name: isGift ? text("recipient_name") : "",
          recipient_phone: isGift ? text("recipient_phone") : "",
          gift_message: isGift ? text("gift_message") : "",
          terms_accepted: form.get("terms_accepted") === "on",
          marketing_consent: form.get("marketing_consent") === "on",
          idempotency_key: idempotencyKey(),
          draft: cart.draft,
        },
      });
      keepCart(cart);
      clear();
      navigate({
        to: "/paiement/$orderId",
        params: { orderId: result.id },
        search: { code: result.access_code },
      });
    } catch (caught) {
      setFormError(caught?.message || "La commande n'a pas pu être enregistrée.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="u-container py-[var(--s6)]">
      <Breadcrumbs items={[{ label: "Panier", to: "/panier" }, { label: "Commande" }]} />
      <CheckoutSteps current={2} />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.8rem,4vw,2.4rem)]">
        Valider ma commande
      </h1>
      <p className="mt-[var(--s2)] text-[var(--gris)]">
        Commande chez <strong className="text-[var(--charbon)]">{vendor?.name || cart.vendor.name}</strong>.
        Le montant total est vérifié par la plateforme, puis vous réglez en ligne par carte ou
        Mobile Money. Le professionnel ne reçoit la commande qu'une fois le paiement confirmé.
      </p>

      <div className="mt-[var(--s5)] grid gap-[var(--s5)] lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <form className="space-y-[var(--s5)]" onSubmit={submit}>
          <section className="card p-[var(--s4)]">
            <h2 className="font-titre text-[1.15rem]">Vos coordonnées</h2>
            <div className="mt-[var(--s3)] grid gap-[var(--s3)] sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="customer_name">
                  Nom et prénom
                </label>
                <input
                  id="customer_name"
                  name="customer_name"
                  required
                  minLength={2}
                  maxLength={80}
                  defaultValue={user?.full_name || ""}
                  className="field"
                  autoComplete="name"
                />
              </div>
              <div>
                <label className="label" htmlFor="customer_phone">
                  Téléphone
                </label>
                <input
                  id="customer_phone"
                  name="customer_phone"
                  required
                  minLength={6}
                  maxLength={30}
                  className="field"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+229 …"
                />
              </div>
            </div>
            <p className="aide mt-[var(--s2)]">
              Votre numéro sert uniquement au professionnel pour cette commande. Il n'est pas publié.
            </p>
          </section>

          <section className="card p-[var(--s4)]">
            <h2 className="font-titre text-[1.15rem]">Comment récupérer la commande</h2>
            <div className="mt-[var(--s3)] space-y-[var(--s2)]">
              {vendor?.offers_pickup !== false ? (
                <label className="flex items-start gap-[var(--s2)] text-[0.95rem]">
                  <input
                    type="radio"
                    name="mode"
                    value="retrait"
                    checked={mode === "retrait"}
                    onChange={() => setMode("retrait")}
                    className="mt-[6px]"
                  />
                  <span>
                    <strong>Retrait sur place</strong>
                    <span className="block text-[0.85rem] text-[var(--gris)]">
                      Vous venez, ou vous envoyez une personne de confiance.
                    </span>
                  </span>
                </label>
              ) : null}
              {vendor?.offers_delivery ? (
                <label className="flex items-start gap-[var(--s2)] text-[0.95rem]">
                  <input
                    type="radio"
                    name="mode"
                    value="livraison"
                    checked={mode === "livraison"}
                    onChange={() => setMode("livraison")}
                    className="mt-[6px]"
                  />
                  <span>
                    <strong>Remise à mon livreur</strong>
                    <span className="block text-[0.85rem] text-[var(--gris)]">
                      Vous mandatez votre propre livreur, la plateforme ne prélève aucun frais.
                    </span>
                  </span>
                </label>
              ) : null}
            </div>

            {mode === "retrait" ? (
              <div className="mt-[var(--s3)]">
                <label className="label" htmlFor="pickup_contact">
                  Personne qui vient retirer (facultatif)
                </label>
                <input
                  id="pickup_contact"
                  name="pickup_contact"
                  maxLength={80}
                  className="field"
                  placeholder="Nom de la personne"
                />
              </div>
            ) : (
              <div className="mt-[var(--s3)] grid gap-[var(--s3)] sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="courier_name">
                    Nom du livreur
                  </label>
                  <input
                    id="courier_name"
                    name="courier_name"
                    required
                    maxLength={80}
                    className="field"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="courier_phone">
                    Téléphone du livreur
                  </label>
                  <input
                    id="courier_phone"
                    name="courier_phone"
                    required
                    maxLength={30}
                    className="field"
                    inputMode="tel"
                  />
                </div>
                <div className="col-span-full">
                  <p className="label">Lieu de livraison</p>
                  <GeoPicker withAddress={false} />
                </div>
                <div>
                  <label className="label" htmlFor="delivery_landmark">
                    Repère
                  </label>
                  <input
                    id="delivery_landmark"
                    name="delivery_landmark"
                    maxLength={160}
                    className="field"
                  />
                </div>
              </div>
            )}

            <div className="mt-[var(--s3)] grid gap-[var(--s3)] sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="coupon_code">
                  Code promo (facultatif)
                </label>
                <input id="coupon_code" name="coupon_code" className="field" maxLength={20} />
                <p className="aide">La remise est appliquée à l'enregistrement de la commande.</p>
              </div>
              <div>
                <label className="label" htmlFor="scheduled_for">
                  Créneau souhaité (facultatif)
                </label>
                <input
                  id="scheduled_for"
                  name="scheduled_for"
                  maxLength={80}
                  className="field"
                  placeholder="Vers 19 h, samedi…"
                />
              </div>
              <div>
                <label className="label" htmlFor="customer_note">
                  Précision pour le professionnel
                </label>
                <input
                  id="customer_note"
                  name="customer_note"
                  maxLength={400}
                  className="field"
                  placeholder="Bien pimenté, sans oignon…"
                />
              </div>
            </div>
          </section>

          <section className="card p-[var(--s4)]">
            <h2 className="font-titre text-[1.15rem]">Offrir cette commande</h2>
            <label className="mt-[var(--s3)] flex items-start gap-[var(--s2)] text-[0.95rem]">
              <input
                id="is_gift"
                name="is_gift"
                type="checkbox"
                className="mt-[6px] h-[20px] w-[20px]"
                checked={isGift}
                onChange={(event) => setIsGift(event.target.checked)}
              />
              <span>
                <strong>C'est un cadeau</strong>
                <span className="block text-[0.85rem] text-[var(--gris)]">
                  Vous réglez, une autre personne reçoit. Elle se présente avec son nom et le code de
                  retrait, que vous lui transmettez.
                </span>
              </span>
            </label>

            {isGift ? (
              <div className="mt-[var(--s3)] grid gap-[var(--s3)] sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="recipient_name">
                    Nom du bénéficiaire
                  </label>
                  <input
                    id="recipient_name"
                    name="recipient_name"
                    required
                    maxLength={80}
                    className="field"
                    placeholder="Nom et prénom"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="recipient_phone">
                    Téléphone du bénéficiaire
                  </label>
                  <input
                    id="recipient_phone"
                    name="recipient_phone"
                    required
                    maxLength={30}
                    className="field"
                    inputMode="tel"
                    placeholder="+229 …"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="gift_message">
                    Petit mot joint au cadeau (facultatif)
                  </label>
                  <input
                    id="gift_message"
                    name="gift_message"
                    maxLength={300}
                    className="field"
                    placeholder="Joyeux anniversaire, régale-toi !"
                  />
                </div>
              </div>
            ) : null}
          </section>

          <section className="card p-[var(--s4)]">
            <h2 className="font-titre text-[1.15rem]">Conditions</h2>
            <div className="mt-[var(--s3)] flex items-start gap-[var(--s2)]">
              <input
                id="terms_accepted"
                name="terms_accepted"
                type="checkbox"
                required
                className="mt-[6px] h-[20px] w-[20px]"
              />
              <div className="min-w-0 text-[0.95rem]">
                <label htmlFor="terms_accepted" className="font-bold">
                  J'accepte les conditions de vente
                </label>
                <p className="text-[0.85rem] text-[var(--gris)]">
                  Consultez les conditions générales de vente et la politique de retour. La fenêtre
                  s'ouvre ici, votre commande reste intacte.
                </p>
                <div className="mt-[var(--s2)] grid grid-cols-2 gap-[var(--s2)]">
                  <button
                    type="button"
                    className="btn btn-outline w-full px-[var(--s2)] text-[0.82rem]"
                    onClick={() => setTermsDoc("cgv")}
                  >
                    Conditions de vente
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline w-full px-[var(--s2)] text-[0.82rem]"
                    onClick={() => setTermsDoc("retours")}
                  >
                    Politique de retour
                  </button>
                </div>
              </div>
            </div>
            <div className="mt-[var(--s3)] flex items-start gap-[var(--s2)]">
              <input
                id="marketing_consent"
                name="marketing_consent"
                type="checkbox"
                className="mt-[6px] h-[20px] w-[20px]"
              />
              <label htmlFor="marketing_consent" className="min-w-0 text-[0.9rem] text-[var(--gris)]">
                Je souhaite recevoir les offres et promotions. Facultatif et indépendant de la
                commande.
              </label>
            </div>
            <p className="aide mt-[var(--s2)]">
              Version {LEGAL_VERSION} · l'acceptation et sa date sont enregistrées avec la commande.
            </p>
          </section>

          {formError ? (
            <p
              role="alert"
              className="border border-[var(--erreur)] p-[var(--s3)] text-[0.9rem] text-[var(--erreur)]"
            >
              <i className="fa-solid fa-circle-exclamation mr-[var(--s2)]" aria-hidden="true" />
              {formError}
            </p>
          ) : null}

          <div className="flex flex-col gap-[var(--s2)] sm:flex-row">
            <button type="submit" className="btn btn-primary flex-1" disabled={pending}>
              {pending ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />
                  Enregistrement…
                </>
              ) : (
                "Enregistrer la commande"
              )}
            </button>
            <Link to="/panier" className="btn btn-outline flex-1">
              Revenir au panier
            </Link>
          </div>
        </form>

        <aside className="card p-[var(--s4)] lg:sticky lg:top-[84px]">
          <h2 className="font-titre text-[1.15rem]">Récapitulatif</h2>
          <div className="mt-[var(--s3)]">
            {state.loading || !state.menu ? (
              <p className="text-[0.9rem] text-[var(--gris)]">
                <i className="fa-solid fa-spinner fa-spin mr-[var(--s2)]" aria-hidden="true" />
                Vérification des prix…
              </p>
            ) : (
              <MenuRecap menu={state.menu} />
            )}
          </div>
          {state.menu ? (
            <div className="mt-[var(--s3)] flex items-center justify-between border-t border-[var(--filet)] pt-[var(--s3)]">
              <span className="font-bold">Total</span>
              <span className="font-titre text-[1.2rem] font-bold">
                {formatXof(state.menu.subtotal_xof)}
              </span>
            </div>
          ) : null}
          <p className="aide mt-[var(--s3)]">
            Paiement en ligne uniquement, aucun règlement en espèces. Les prix sont vérifiés par la plateforme au moment de
            l'enregistrement.
          </p>
        </aside>
      </div>

      <TermsDialog docKey={termsDoc} onClose={() => setTermsDoc("")} />
    </div>
  );
}