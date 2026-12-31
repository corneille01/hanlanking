import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { formatHeure } from "@/lib/format";
import { MessageMedia } from "@/components/order/MessageMedia";

/** Un message de la conversation : texte, audio, vidéo ou fichier joint, avec ses actions. */
export function MessageBubble({ message, isMine, authorLabel, onEdit, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.body || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const openAttachment = async () => {
    setError("");
    try {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({
        file_uri: message.attachment_uri,
      });
      window.open(signed_url, "_blank", "noopener");
    } catch {
      setError("Fichier indisponible.");
    }
  };

  const runDelete = (scope) => {
    setError("");
    Promise.resolve(onDelete(message.id, scope)).catch((caught) =>
      setError(caught?.message || "Action impossible."),
    );
  };

  const save = async () => {
    if (!draft.trim()) return;
    setBusy(true);
    try {
      await onEdit(message.id, draft.trim());
      setEditing(false);
    } catch (caught) {
      setError(caught?.message || "Modification impossible.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
      <div
        className="max-w-[85%] border p-[var(--s2)] px-[var(--s3)] text-[0.95rem]"
        style={{
          borderColor: isMine ? "var(--kpete)" : "var(--filet)",
          background: isMine ? "var(--cendre-2)" : "var(--surface)",
        }}
      >
        {message.deleted ? (
          <p className="italic text-[var(--gris)]">Message supprimé</p>
        ) : editing ? (
          <div>
            <textarea
              className="field text-[0.95rem]"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={600}
              aria-label="Modifier le message"
            />
            <div className="mt-[var(--s2)] flex gap-[var(--s2)]">
              <button type="button" className="btn btn-primary h-[36px] texte-app text-[0.8rem]" onClick={save} disabled={busy}>
                Enregistrer
              </button>
              <button
                type="button"
                className="btn btn-quiet h-[36px] texte-app text-[0.8rem]"
                onClick={() => {
                  setDraft(message.body || "");
                  setEditing(false);
                }}
              >
                Annuler
              </button>
            </div>
          </div>
        ) : (
          <>
            {message.media_uri ? <MessageMedia message={message} /> : null}
            {message.attachment_uri ? (
              <button type="button" className="underline" onClick={openAttachment}>
                <i className="fa-solid fa-paperclip mr-[var(--s2)]" aria-hidden="true" />
                {message.attachment_name || "Pièce jointe"}
              </button>
            ) : null}
            {message.body ? <p className="multiligne break-words">{message.body}</p> : null}
          </>
        )}

        <p className="mt-[2px] texte-app text-[0.75rem] text-[var(--gris)]">
          {authorLabel}
          {message.created_date ? ` · ${formatHeure(message.created_date)}` : ""}
          {message.edited_at ? " · modifié" : ""}
        </p>

        {!message.deleted && !editing ? (
          <div className="mt-[2px] flex flex-wrap gap-x-[var(--s2)] texte-app text-[0.72rem]">
            {isMine && !message.media_uri && !message.attachment_uri ? (
              <button type="button" className="underline" onClick={() => setEditing(true)}>
                Modifier
              </button>
            ) : null}
            <button type="button" className="underline" onClick={() => runDelete("self")}>
              Masquer pour moi
            </button>
            {isMine ? (
              <button type="button" className="underline" onClick={() => runDelete("all")}>
                Supprimer pour tous
              </button>
            ) : null}
          </div>
        ) : null}

        {error ? (
          <p className="mt-[2px] texte-app text-[0.75rem] text-[var(--erreur)]" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}