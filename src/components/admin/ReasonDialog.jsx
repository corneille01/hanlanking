import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const MIN_REASON = 3;

/**
 * Fenêtre de saisie du motif d'une action sur un compte.
 * Le minimum est annoncé à la frappe : la personne ne découvre pas la règle
 * après l'envoi, sous forme de message technique.
 */
export default function ReasonDialog({ open, account, patch, busy, error, onCancel, onConfirm }) {
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (open) setReason("");
  }, [open]);

  const trimmed = reason.trim();
  const valid = trimmed.length >= MIN_REASON;
  const suspending = patch?.suspended === true;
  const reactivating = patch?.suspended === false;
  const removing = patch?.remove === true;
  const title = removing
    ? "Supprimer définitivement ce compte"
    : suspending
    ? "Suspendre ce compte"
    : reactivating
      ? "Réactiver ce compte"
      : "Changer le rôle";
  const confirmLabel = removing ? "Supprimer" : suspending ? "Suspendre" : reactivating ? "Réactiver" : "Confirmer";

  return (
    <Dialog open={open} onOpenChange={(value) => (value ? null : onCancel())}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-[420px] bg-[var(--surface)]">
        <DialogHeader>
          <DialogTitle className="font-titre text-[1.15rem]">{title}</DialogTitle>
          <DialogDescription className="break-all">
            {account ? account.email : ""}
          </DialogDescription>
        </DialogHeader>

        <div>
          <label className="label" htmlFor="reason-field">
            Motif
          </label>
          <textarea
            id="reason-field"
            autoFocus
            className="field"
            maxLength={300}
            placeholder="Ex. : demande du client, fraude signalée"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            aria-describedby="reason-hint"
            aria-invalid={trimmed.length > 0 && !valid}
          />
          <p id="reason-hint" className="aide mt-[var(--s2)]">
            {valid
              ? `${trimmed.length}/300 caractères`
              : `${MIN_REASON} caractères minimum (${trimmed.length}/${MIN_REASON})`}
          </p>
          {error ? (
            <p role="alert" className="mt-[var(--s2)] text-[0.9rem] text-[var(--erreur)]">
              {error}
            </p>
          ) : null}
        </div>

        <DialogFooter className="gap-[var(--s2)]">
          <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
            Annuler
          </Button>
          <Button type="button" onClick={() => onConfirm(trimmed)} disabled={!valid || busy}>
            {busy ? "Enregistrement…" : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}