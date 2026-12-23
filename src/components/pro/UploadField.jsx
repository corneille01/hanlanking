import { useState } from "react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";

/**
 * Envoi d'un fichier vers le stockage de l'application.
 * `private` pour les justificatifs, public pour les visuels de la fiche.
 */
export function UploadField({ label, accept, kind = "public", value, onChange, hint }) {
  const [busy, setBusy] = useState(false);

  const send = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      if (kind === "private") {
        const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
        onChange(file_uri);
      } else {
        const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
        onChange(file_url);
      }
      toast.success(`${label} enregistré.`);
    } catch (caught) {
      toast.error(caught?.message || "Le fichier n'a pas pu être envoyé.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="text-[0.85rem]">
      <p className="font-bold">{label}</p>
      <div className="mt-[var(--s2)] flex flex-wrap items-center gap-[var(--s2)]">
        <label className="btn btn-outline cursor-pointer text-[0.85rem]">
          <i className="fa-solid fa-upload" aria-hidden="true" />
          {value ? "Remplacer" : "Choisir un fichier"}
          <input
            type="file"
            accept={accept}
            className="sr-only"
            disabled={busy}
            onChange={(event) => send(event.target.files?.[0])}
          />
        </label>
        {value ? (
          <button
            type="button"
            className="btn btn-quiet text-[0.85rem]"
            disabled={busy}
            onClick={() => onChange("")}
          >
            Retirer
          </button>
        ) : null}
        <span className="text-[var(--gris)]">
          {busy ? "Envoi…" : value ? "Fichier enregistré" : "Aucun fichier"}
        </span>
      </div>
      {hint ? <p className="aide mt-[var(--s2)]">{hint}</p> : null}
    </div>
  );
}