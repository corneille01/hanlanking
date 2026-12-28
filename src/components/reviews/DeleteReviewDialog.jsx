import { LoaderCircle, Trash2 } from "lucide-react";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function DeleteReviewDialog({ open, busy, onClose, onConfirm }) {
  return (
    <AlertDialog open={open} onOpenChange={(value) => { if (!value && !busy) onClose(); }}>
      <AlertDialogContent className="w-[calc(100%-2rem)] max-w-sm bg-surface">
        <AlertDialogHeader>
          <AlertDialogTitle>Supprimer cet avis ?</AlertDialogTitle>
          <AlertDialogDescription>Cette suppression est définitive.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel disabled={busy}>Annuler</AlertDialogCancel>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={onConfirm}>
            {busy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Trash2 className="h-4 w-4" aria-hidden="true" />}
            {busy ? "Suppression…" : "Supprimer"}
          </button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}