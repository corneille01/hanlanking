import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { updateReview, deleteReview } from "@/lib/server-fns-reviews";
import { Stars, StarInput } from "@/components/reviews/Stars";
import { ReviewMedia } from "@/components/reviews/ReviewMedia";
import DeleteReviewDialog from "@/components/reviews/DeleteReviewDialog";

/**
 * Liste des avis. Un avis est modifiable par son auteur, par le professionnel
 * concerné et par l'administration ; `canManage` vient du serveur.
 */
export function ReviewList({ reviews, canManage = false, viewerId = "" }) {
  const router = useRouter();
  const edit = useServerFn(updateReview);
  const remove = useServerFn(deleteReview);
  const [editing, setEditing] = useState("");
  const [draft, setDraft] = useState({ rating: 0, comment: "" });
  const [busy, setBusy] = useState("");
  const [deleting, setDeleting] = useState(null);

  if (!reviews.length) {
    return (
      <p className="mt-[var(--s3)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
        Aucun avis pour le moment. Les avis viennent uniquement de clients ayant commandé et réglé
        chez ce professionnel.
      </p>
    );
  }

  const startEdit = (review) => {
    setEditing(review.id);
    setDraft({ rating: Number(review.rating) || 0, comment: review.comment || "" });
  };

  const save = async (review) => {
    setBusy(review.id);
    try {
      await edit({ data: { review_id: review.id, rating: draft.rating, comment: draft.comment } });
      toast.success("Avis mis à jour.");
      setEditing("");
      await router.invalidate();
    } catch (caught) {
      toast.error(caught?.message || "L'avis n'a pas pu être modifié.");
    } finally {
      setBusy("");
    }
  };

  const destroy = async (review) => {
    setBusy(review.id);
    try {
      await remove({ data: { review_id: review.id } });
      toast.success("Avis supprimé.");
      setDeleting(null);
      await router.invalidate();
    } catch (caught) {
      toast.error(caught?.message || "L'avis n'a pas pu être supprimé.");
    } finally {
      setBusy("");
    }
  };

  return (
    <>
    <ul className="mt-[var(--s3)] divide-y divide-[var(--filet)] border-y border-[var(--filet)]">
      {reviews.map((review) => {
        const manageable = canManage || (viewerId && review.user_id === viewerId);
        const isEditing = editing === review.id;
        return (
          <li key={review.id} className="py-[var(--s3)]">
            <div className="flex flex-wrap items-center justify-between gap-[var(--s2)]">
              <p className="font-bold">{review.user_name || "Client"}</p>
              <Stars value={review.rating} size="0.8rem" showLabel={false} />
            </div>

            {isEditing ? (
              <div className="mt-[var(--s2)]">
                <StarInput
                  value={draft.rating}
                  onChange={(value) => setDraft((current) => ({ ...current, rating: value }))}
                />
                <textarea
                  className="field mt-[var(--s2)]"
                  maxLength={600}
                  value={draft.comment}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, comment: event.target.value }))
                  }
                  aria-label="Modifier le commentaire de l'avis"
                />
                <div className="mt-[var(--s2)] flex flex-wrap gap-[var(--s2)]">
                  <button
                    type="button"
                    className="btn btn-primary text-[0.85rem]"
                    disabled={busy === review.id}
                    onClick={() => save(review)}
                  >
                    Enregistrer
                  </button>
                  <button
                    type="button"
                    className="btn btn-quiet text-[0.85rem]"
                    onClick={() => setEditing("")}
                  >
                    Annuler
                  </button>
                </div>
              </div>
            ) : (
              <>
                {review.comment ? (
                  <p className="multiligne mt-[var(--s1)] text-[0.92rem] text-[var(--gris)]">
                    {review.comment}
                  </p>
                ) : null}
                <ReviewMedia uri={review.media_uri} kind={review.media_kind} />
                {review.edited_at ? (
                  <p className="aide mt-[var(--s1)]">Avis modifié par son auteur ou le professionnel.</p>
                ) : null}
                {manageable ? (
                  <div className="mt-[var(--s2)] flex flex-wrap gap-[var(--s2)]">
                    <button
                      type="button"
                      className="btn btn-outline text-[0.8rem]"
                      onClick={() => startEdit(review)}
                    >
                      <i className="fa-solid fa-pen" aria-hidden="true" />
                      Modifier
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger text-[0.8rem]"
                      disabled={busy === review.id}
                      onClick={() => setDeleting(review)}
                    >
                      <i className="fa-solid fa-trash" aria-hidden="true" />
                      Supprimer
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </li>
        );
      })}
    </ul>
    <DeleteReviewDialog open={Boolean(deleting)} busy={Boolean(busy)} onClose={() => setDeleting(null)} onConfirm={() => deleting && destroy(deleting)} />
    </>
  );
}