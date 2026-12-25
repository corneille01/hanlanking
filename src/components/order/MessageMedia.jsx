import { useState } from "react";
import { base44 } from "@/api/base44Client";

/** Pièce jointe audio ou vidéo : le lien signé n'est créé qu'au moment de la lecture. */
export function MessageMedia({ message }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isVideo = message.media_kind === "video";
  const seconds = Math.round(Number(message.media_seconds) || 0);

  const open = async () => {
    if (url) return;
    setBusy(true);
    try {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({
        file_uri: message.media_uri,
      });
      setUrl(signed_url);
      setError("");
    } catch {
      setError("Lecture impossible pour le moment.");
    } finally {
      setBusy(false);
    }
  };

  if (url) {
    return isVideo ? (
      <video src={url} controls className="mt-[var(--s1)] w-full max-w-[280px] bg-[var(--charbon)]" />
    ) : (
      <audio src={url} controls autoPlay className="mt-[var(--s1)] w-full max-w-[260px]" />
    );
  }

  return (
    <span className="mt-[var(--s1)] inline-flex flex-col items-start gap-[2px]">
      <button
        type="button"
        onClick={open}
        disabled={busy}
        className="btn btn-outline h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
      >
        <i
          className={isVideo ? "fa-solid fa-circle-play" : "fa-solid fa-play"}
          aria-hidden="true"
        />
        {busy ? "Ouverture…" : isVideo ? "Lire la vidéo" : "Écouter le message"}
        {seconds ? ` · ${seconds} s` : ""}
      </button>
      {error ? <span className="text-[0.78rem] text-[var(--erreur)]">{error}</span> : null}
    </span>
  );
}