import { useRef, useState } from "react";
import { base44 } from "@/api/base44Client";

const MAX_BYTES = 10 * 1024 * 1024;

/** Envoi d'un fichier joint dans la conversation (stocké en privé). */
export function AttachmentButton({ onSend, disabled = false }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setError("Fichier trop volumineux : 10 Mo maximum.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      const kind = file.type.startsWith("image/")
        ? "image"
        : file.type === "application/pdf"
          ? "document"
          : "autre";
      await onSend({
        attachment_uri: file_uri,
        attachment_name: file.name.slice(0, 120),
        attachment_kind: kind,
      });
    } catch (caught) {
      setError(caught?.message || "L'envoi a échoué.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex flex-col">
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.pdf,.doc,.docx"
        className="sr-only"
        onChange={pick}
        aria-label="Choisir un fichier à joindre"
      />
      <button
        type="button"
        className="btn btn-outline text-[0.85rem]"
        onClick={() => inputRef.current?.click()}
        disabled={busy || disabled}
      >
        <i className="fa-solid fa-paperclip" aria-hidden="true" />
        {busy ? "Envoi…" : "Joindre"}
      </button>
      {error ? (
        <span className="mt-[2px] text-[0.75rem] text-[var(--erreur)]" role="alert">
          {error}
        </span>
      ) : null}
    </span>
  );
}