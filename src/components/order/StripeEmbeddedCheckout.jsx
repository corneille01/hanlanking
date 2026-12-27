import { useEffect, useRef, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * Formulaire de paiement Stripe monté dans une fenêtre de l'application :
 * le client ne quitte jamais HANLAN. Le succès affiché ici n'a aucune valeur
 * comptable, seule la confirmation du prestataire fait foi côté serveur.
 */
export function StripeEmbeddedCheckout({
  open,
  onOpenChange,
  clientSecret,
  publishableKey,
  onCompleted,
}) {
  const mount = useRef(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !clientSecret || !publishableKey || !mount.current) return undefined;
    let alive = true;
    let checkout = null;

    setError("");
    (async () => {
      try {
        const stripe = await loadStripe(publishableKey);
        if (!alive || !stripe) return;
        checkout = await stripe.initEmbeddedCheckout({
          clientSecret,
          onComplete: () => onCompleted?.(),
        });
        if (!alive) {
          checkout.destroy();
          return;
        }
        checkout.mount(mount.current);
      } catch {
        if (alive) setError("Le formulaire de paiement n'a pas pu être affiché.");
      }
    })();

    return () => {
      alive = false;
      checkout?.destroy();
    };
  }, [open, clientSecret, publishableKey]);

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
        <div ref={mount} className="mt-[var(--s3)] min-h-[320px]" />
        {error ? (
          <p className="text-[0.9rem] text-[var(--erreur)]" role="alert">
            {error}
          </p>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}