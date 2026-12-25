import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { reportVendor } from "@/lib/server-fns";
import { SingleSelectSheet } from "@/components/forms/SingleSelectSheet";

const MOTIFS = [
  { value: "donnee_erronee", label: "Donnée erronée (adresse, horaire, prix)" },
  { value: "etablissement_ferme", label: "Établissement fermé" },
  { value: "contenu_inapproprie", label: "Contenu inapproprié" },
  { value: "usurpation", label: "Usurpation" },
  { value: "autre", label: "Autre" },
];

export function ReportDialog({ vendor }) {
  const sendReport = useServerFn(reportVendor);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("donnee_erronee");

  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      await sendReport({
        data: {
          vendor_id: vendor.id,
          category,
          message: String(form.get("message")),
          contact: String(form.get("contact") || ""),
        },
      });
      toast.success("Signalement envoyé. Il sera examiné par un modérateur.");
      setOpen(false);
    } catch (caught) {
      setError(caught?.message || "Le signalement n'a pas pu être envoyé.");
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className="btn btn-outline text-[0.9rem]">
          <i className="fa-solid fa-flag" aria-hidden="true" />
          Signaler une information
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-titre text-[1.25rem]">
            Signaler une information sur {vendor.name}
          </DialogTitle>
          <DialogDescription>
            Aucun compte n'est nécessaire. Ne communiquez pas de données sensibles.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-[var(--s4)]">
          <div>
            <label className="label" htmlFor="report-category">
              Motif
            </label>
            <SingleSelectSheet
              id="report-category"
              label="Motif du signalement"
              value={category}
              onChange={setCategory}
              options={MOTIFS}
            />
          </div>
          <div>
            <label className="label" htmlFor="report-message">
              Ce qui doit être corrigé
            </label>
            <textarea
              id="report-message"
              name="message"
              className="field"
              required
              minLength={10}
              maxLength={1200}
              placeholder="Décrivez ce qui est erroné ou ce qui pose problème."
            />
          </div>
          <div>
            <label className="label" htmlFor="report-contact">
              Votre contact (facultatif)
            </label>
            <input id="report-contact" name="contact" className="field" maxLength={120} />
          </div>
          {error ? (
            <p className="border border-[var(--erreur)] p-[var(--s3)] text-[0.9rem] text-[var(--erreur)]">
              <i className="fa-solid fa-circle-exclamation mr-[var(--s2)]" aria-hidden="true" />
              {error}
            </p>
          ) : null}
          <button type="submit" className="btn btn-primary w-full" disabled={pending}>
            {pending ? "Envoi…" : "Envoyer le signalement"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}