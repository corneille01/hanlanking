import { useEffect, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * Formulaire de paiement Stripe monté dans une fenêtre de l'application : le
 * client ne quitte jamais HANLAN. Le succès affiché ici n'a aucune valeur
 * comptable, seule la confirmation du prestataire fait foi côté serveur.
 *
 * Le montage attend que le conteneur existe réellement dans la page (ref par
 * état), sinon Stripe n'a nulle part où s'afficher et la fenêtre reste vide.
 */
export function StripeEmbeddedCheckout({
  open,
  onOpenChange,
  clientSecret,
  publishableKey,
  onCompleted,
  onFallback,
}) {
  const [node, setNode] = useState(null);
  const [ready, setReady] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !clientSecret || !publishableKey || !node) return undefined;
    let alive = true;
    let checkout = null;

    setError("");
    setReady(false);
    setSlow(false);

    // Si le formulaire ne s'affiche pas, une solution de repli est proposée.
    const watchdog = setTimeout(() => {
      if (alive) setSlow(true);
    }, 7000);

    (async () => {
      try {
        const stripe = await loadStripe(publishableKey);
        if (!alive) return;
        if (!stripe) throw new Error("Le module de paiement n'a pas pu être chargé.");
        checkout = await stripe.initEmbeddedCheckout({
          clientSecret,
          onComplete: () => onCompleted?.(),
        });
        if (!alive) {
          checkout.destroy();
          return;
        }
        checkout.mount(node);
        clearTimeout(watchdog);
        setReady(true);
      } catch (caught) {
        console.error("Stripe embedded checkout", caught);
        if (alive) {
          setError(caught?.message || "Le formulaire de paiement n'a pas pu être affiché.");
          setSlow(true);
        }
      }
    })();

    return () => {
      alive = false;
      clearTimeout(watchdog);
      checkout?.destroy();
    };
  }, [open, clientSecret, publishableKey, node]);

  const useFallback = async () => {
    setBusy(true);
    try {
      await onFallback?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1rem)] max-w-[560px] p-[var(--s4)]">
        <DialogHeader>
          <DialogTitle className="font-titre text-[1.1rem]">Paiement par carte</DialogTitle>
          <DialogDescription className="aide">
            Vous restez sur HANLAN. Le paiement est vérifié par le prestataire avant d'être
            transmis au professionnel.
          </DialogDescription>
        </DialogHeader>
        <div ref={setNode} className="mt-[var(--s3)] min-h-[320px]" />
        {!ready && !error ? (
          <p className="aide" role="status">
            <i className="fa-solid fa-circle-notch mr-[var(--s2)] animate-spin" aria-hidden="true" />
            Chargement du formulaire de paiement…
          </p>
        ) : null}
        {error ? (
          <p className="text-[0.9rem] text-[var(--erreur)]" role="alert">
            {error}
          </p>
        ) : null}
        {slow && onFallback ? (
          <button type="button" className="btn btn-outline w-full" onClick={useFallback} disabled={busy}>
            <i className="fa-solid fa-lock mr-[var(--s2)]" aria-hidden="true" />
            {busy ? "Ouverture…" : "Continuer vers la page de paiement sécurisée"}
          </button>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}