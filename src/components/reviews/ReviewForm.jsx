import { useRef, useState } from "react";
import { LoaderCircle, Paperclip } from "lucide-react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { createReview } from "@/lib/server-fns-reviews";
import { StarInput } from "@/components/reviews/Stars";

const MAX_BYTES = 20 * 1024 * 1024;

/** Dépôt d'un avis : note, texte libre, et un fichier audio ou vidéo. */
export function ReviewForm({ vendorId, orderId }) {
  const router = useRouter();
  const submit = useServerFn(createReview);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [media, setMedia] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const fileInput = useRef(null);

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const kind = file.type.startsWith("video")
      ? "video"
      : file.type.startsWith("audio")
        ? "audio"
        : null;
    if (!kind) {
      setError("Choisissez un fichier audio ou vidéo.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Fichier trop lourd : 20 Mo maximum.");
      return;
    }
    setError("");
    setUploading(true);
    try {
      // Le média de l'avis est stocké en privé ; il est signé à l'affichage.
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      setMedia({ kind, uri: file_uri, name: file.name });
    } catch (caught) {
      setError(caught?.message || "Le fichier n'a pas pu être envoyé.");
    } finally {
      setUploading(false);
    }
  };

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
        data: {
          vendor_id: vendorId,
          order_id: orderId,
          rating,
          comment: comment.trim(),
          media_uri: media?.uri || "",
          media_kind: media?.kind,
        },
      });
      toast.success("Merci, votre avis est publié.");
      setRating(0);
      setComment("");
      setMedia(null);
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
        Votre avis (facultatif)
      </label>
      <textarea
        id="review-comment"
        className="field"
        maxLength={600}
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        placeholder="Accueil, cuisson, portion, respect de l'heure…"
      />

      <div className="mt-[var(--s3)]">
        <label className="label" htmlFor="review-media">
          Ajouter un audio ou une vidéo (facultatif)
        </label>
        <input
          ref={fileInput}
          id="review-media"
          type="file"
          accept="audio/*,video/*"
          onChange={onFile}
          disabled={uploading || pending}
          className="sr-only"
          tabIndex={-1}
        />
        <button
          type="button"
          className="btn btn-outline w-full sm:w-auto"
          disabled={uploading || pending}
          onClick={() => fileInput.current?.click()}
        >
          {uploading ? <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Paperclip className="h-5 w-5" aria-hidden="true" />}
          {uploading ? "Envoi du fichier…" : "Choisir un fichier"}
        </button>
        <p className="aide mt-[var(--s1)]">
          {uploading
            ? "Envoi du fichier…"
            : media
              ? `Fichier joint : ${media.name} (${media.kind === "video" ? "vidéo" : "audio"})`
              : "20 Mo maximum. Le fichier est stocké de façon privée et signé à l'affichage."}
        </p>
        {media ? (
          <button
            type="button"
            className="btn btn-quiet mt-[var(--s1)] text-[0.85rem]"
            onClick={() => setMedia(null)}
          >
            Retirer le fichier
          </button>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="mt-[var(--s2)] text-[0.9rem] text-[var(--erreur)]">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        className="btn btn-primary mt-[var(--s3)] w-full"
        disabled={pending || uploading}
      >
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