import { useState } from "react";
import { base44 } from "@/api/base44Client";

/** Pièce jointe audio, vidéo ou fichier : le lien signé n'est créé qu'au moment de l'ouverture. */
export function MessageMedia({ message }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isVideo = message.media_kind === "video";
  const isFile = message.media_kind === "file";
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

  if (url && isFile) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-[var(--s1)] inline-flex items-center gap-[var(--s2)] text-[0.9rem] underline"
      >
        <i className="fa-solid fa-paperclip" aria-hidden="true" />
        {message.media_name || "Pièce jointe"}
      </a>
    );
  }

  if (url) {
    return isVideo ? (
      <video src={url} controls className="mt-[var(--s1)] w-full max-w-[280px] bg-[var(--charbon)]" />
    ) : (
      <audio src={url} controls autoPlay className="mt-[var(--s1)] w-full max-w-[260px]" />
    );
  }

  const label = isFile
    ? message.media_name || "Ouvrir la pièce jointe"
    : isVideo
      ? "Lire la vidéo"
      : "Écouter le message";

  return (
    <span className="mt-[var(--s1)] inline-flex flex-col items-start gap-[2px]">
      <button
        type="button"
        onClick={open}
        disabled={busy}
        className="btn btn-outline h-[38px] max-w-full px-[var(--s3)] text-[0.85rem]"
      >
        <i
          className={
            isFile
              ? "fa-solid fa-paperclip"
              : isVideo
                ? "fa-solid fa-circle-play"
                : "fa-solid fa-play"
          }
          aria-hidden="true"
        />
        <span className="truncate">{busy ? "Ouverture…" : label}</span>
        {!isFile && seconds ? ` · ${seconds} s` : ""}
      </button>
      {error ? <span className="text-[0.78rem] text-[var(--erreur)]">{error}</span> : null}
    </span>
  );
}