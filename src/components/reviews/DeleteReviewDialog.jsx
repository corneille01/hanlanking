import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Trash2 } from "lucide-react";

export default function DeleteReviewDialog({ onConfirm, busy }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button type="button" className="btn btn-danger text-[0.8rem]" disabled={busy}>
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          {busy ? "Suppression…" : "Supprimer"}
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent className="w-[calc(100%-var(--s6))] border-filet bg-surface">
        <AlertDialogHeader>
          <AlertDialogTitle>Supprimer cet avis ?</AlertDialogTitle>
          <AlertDialogDescription>Cette suppression est définitive.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} disabled={busy}>Supprimer l'avis</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}