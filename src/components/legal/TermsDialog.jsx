import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LEGAL_DOCUMENTS, LEGAL_VERSION } from "@/lib/legal";

/**
 * Fenêtre modale intégrée pour consulter les conditions pendant l'achat.
 * La fermeture ramène à la commande sans rien perdre.
 */
export function TermsDialog({ docKey, onClose }) {
  const doc = docKey ? LEGAL_DOCUMENTS[docKey] : null;

  return (
    <Dialog open={Boolean(doc)} onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="max-h-[85vh] overflow-y-auto border-[var(--filet)] bg-[var(--surface)]">
        {doc ? (
          <>
            <DialogHeader>
              <DialogTitle className="font-titre text-[1.2rem]">{doc.title}</DialogTitle>
              <DialogDescription className="text-[0.85rem] text-[var(--gris)]">
                Version du {LEGAL_VERSION}. Document de travail, non validé par un juriste.
              </DialogDescription>
            </DialogHeader>

            <div className="justifie space-y-[var(--s3)] text-[0.92rem]">
              {doc.sections.map((section) => (
                <section key={section.heading}>
                  <h3 className="font-titre text-[1rem]">{section.heading}</h3>
                  {section.body.map((paragraph) => (
                    <p key={paragraph} className="mt-[var(--s1)] text-[var(--gris)]">
                      {paragraph}
                    </p>
                  ))}
                </section>
              ))}
            </div>

            <button type="button" className="btn btn-primary w-full" onClick={onClose}>
              Revenir à ma commande
            </button>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}