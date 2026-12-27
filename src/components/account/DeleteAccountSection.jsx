import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { deleteMyAccount } from "@/lib/server-fns-account";
import { useAuth } from "@/lib/AuthContext";

/** Suppression du compte : conséquences détaillées puis confirmation explicite. */
export default function DeleteAccountSection() {
  const remove = useServerFn(deleteMyAccount);
  const { logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    setBusy(true);
    setError("");
    try {
      await remove();
      window.localStorage.clear();
      logout();
    } catch {
      setBusy(false);
      setError("La suppression n'a pas abouti. Réessayez dans un instant.");
    }
  };

  return (
    <section className="mt-[var(--s7)] border border-[var(--erreur)] p-[var(--s4)]">
      <h2 className="font-titre text-[1.2rem] text-[var(--erreur)]">Supprimer mon compte</h2>
      <div className="justifie mt-[var(--s2)] space-y-[var(--s2)] text-[0.95rem] text-[var(--gris)]">
        <p>
          Cette action est définitive et ne peut pas être annulée. Voici ce qu'elle change :
        </p>
        <ul className="list-disc space-y-[var(--s1)] pl-[var(--s4)]">
          <li>
            Votre nom, votre téléphone et votre adresse sont effacés de vos commandes. Les commandes
            elles-mêmes restent enregistrées, sans lien avec vous, pour la comptabilité.
          </li>
          <li>Votre Roi cochon et vos notifications sont supprimés, ainsi que vos favoris et votre panier sur cet appareil.</li>
          <li>Vos avis restent publiés, signés « Compte supprimé ».</li>
          <li>
            Une commande en cours n'est pas annulée : le professionnel continue de la préparer et
            vous pouvez la suivre avec sa référence et son code de suivi.
          </li>
          <li>Vous êtes déconnecté de l'application à la fin.</li>
        </ul>
      </div>

      {error ? (
        <p role="alert" className="mt-[var(--s3)] text-[0.9rem] text-[var(--erreur)]">
          {error}
        </p>
      ) : null}

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <button type="button" className="btn btn-danger mt-[var(--s3)]" disabled={busy}>
            Supprimer mon compte
          </button>
        </AlertDialogTrigger>
        <AlertDialogContent className="border-[var(--filet)] bg-[var(--surface)]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-titre text-[1.2rem]">
              Supprimer définitivement votre compte ?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[0.95rem] text-[var(--gris)]">
              Vos données personnelles seront effacées et votre Roi cochon perdu. Vos commandes
              resteront enregistrées sans votre nom. Cette action ne peut pas être annulée.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="btn btn-outline">Conserver mon compte</AlertDialogCancel>
            <AlertDialogAction className="btn btn-danger" onClick={confirm} disabled={busy}>
              {busy ? "Suppression…" : "Oui, supprimer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}