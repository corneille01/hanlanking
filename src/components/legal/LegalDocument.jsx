import { Link } from "@tanstack/react-router";
import { LEGAL_DOCUMENTS, LEGAL_ORDER, LEGAL_VERSION } from "@/lib/legal";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { HanlanText } from "@/components/HanlanTerm";

/** Affiche un document juridique, avec son statut de projet et ses points à valider. */
export function LegalDocument({ docKey }) {
  const doc = LEGAL_DOCUMENTS[docKey];
  if (!doc) return null;

  return (
    <div className="u-container py-[var(--s6)]">
      <Breadcrumbs items={[{ label: doc.title }]} />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.7rem,4.2vw,2.6rem)]">
        <HanlanText>{doc.title}</HanlanText>
      </h1>
      <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--gris)]">Version du {LEGAL_VERSION}</p>

      <nav aria-label="Documents juridiques" className="mt-[var(--s4)] flex flex-wrap gap-[var(--s2)]">
        {LEGAL_ORDER.map((key) => (
          <Link
            key={key}
            to={`/${key}`}
            className={`btn text-[0.82rem] ${key === docKey ? "btn-primary" : "btn-outline"}`}
          >
            {LEGAL_DOCUMENTS[key].title}
          </Link>
        ))}
        <Link to="/mentions-legales" className="btn btn-outline text-[0.82rem]">
          Mentions légales
        </Link>
      </nav>

      <div className="justifie mt-[var(--s6)] max-w-[var(--mesure)] space-y-[var(--s5)]">
        {doc.sections.map((section) => (
          <section key={section.heading}>
              <h2 className="font-titre text-[1.25rem]"><HanlanText>{section.heading}</HanlanText></h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="mt-[var(--s2)] text-[0.95rem] text-[var(--gris)]">
                  <HanlanText>{paragraph}</HanlanText>
                </p>
            ))}
          </section>
        ))}

      </div>

      <div className="mt-[var(--s6)] flex flex-wrap gap-[var(--s2)] border-t border-[var(--filet)] pt-[var(--s4)]">
        <Link to="/vendeurs" className="btn btn-primary">
          Retour aux professionnels
        </Link>
        <Link to="/" className="btn btn-outline">
          Accueil
        </Link>
      </div>
    </div>
  );
}
