import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { createReview } from "@/lib/server-fns-reviews";
import { StarInput } from "@/components/reviews/Stars";

export function ReviewForm({ vendorId, orderId }) {
  const router = useRouter();
  const submit = useServerFn(createReview);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!rating) {
      setError("Choisissez une note de 1 à 5 étoiles.");
      return;
    }
    setPending(true);
    setError("");
    try {
      await submit({
        data: { vendor_id: vendorId, order_id: orderId, rating, comment: comment.trim() },
      });
      toast.success("Merci, votre avis est publié.");
      setRating(0);
      setComment("");
      await router.invalidate();
    } catch (caught) {
      setError(caught?.message || "L'avis n'a pas pu être enregistré.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="card mt-[var(--s3)] p-[var(--s4)]">
      <h3 className="font-titre text-[1.05rem]">Laisser un avis</h3>
      <p className="aide mt-[var(--s1)]">
        Vous avez commandé et réglé chez ce professionnel. Votre note compte dans sa réputation.
      </p>
      <div className="mt-[var(--s3)]">
        <StarInput value={rating} onChange={setRating} />
      </div>
      <label className="label mt-[var(--s3)]" htmlFor="review-comment">
        Commentaire (facultatif)
      </label>
      <textarea
        id="review-comment"
        className="field"
        maxLength={600}
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        placeholder="Accueil, cuisson, portion, respect de l'heure…"
      />
      {error ? (
        <p role="alert" className="mt-[var(--s2)] text-[0.9rem] text-[var(--erreur)]">
          {error}
        </p>
      ) : null}
      <button type="submit" className="btn btn-primary mt-[var(--s3)] w-full" disabled={pending}>
        {pending ? (
          <>
            <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />
            Envoi…
          </>
        ) : (
          "Publier mon avis"
        )}
      </button>
    </form>
  );
}