import { useState } from "react";

/** Partage natif quand il existe, copie du lien sinon. */
export function ShareButton({ path, title, text }) {
  const [note, setNote] = useState("");

  const share = async () => {
    const url = `${window.location.origin}${path}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {
        /* partage annulé : on retombe sur la copie */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setNote("Lien copié");
    } catch {
      setNote("Copie impossible");
    }
  };

  return (
    <span className="inline-flex items-center gap-[var(--s2)]">
      <button type="button" className="btn btn-outline px-[var(--s3)] text-[0.9rem]" onClick={share}>
        <i className="fa-solid fa-share-nodes" aria-hidden="true" />
        Partager
      </button>
      <span className="text-[0.8rem] text-[var(--gris)]" role="status" aria-live="polite">
        {note}
      </span>
    </span>
  );
}