import { Link } from "@tanstack/react-router";
import { LEGAL_DOCUMENTS, LEGAL_ORDER, LEGAL_VERSION } from "@/lib/legal";
import { Breadcrumbs } from "@/components/Breadcrumbs";

/** Affiche un document juridique, avec son statut de projet et ses points à valider. */
export function LegalDocument({ docKey }) {
  const doc = LEGAL_DOCUMENTS[docKey];
  if (!doc) return null;

  return (
    <div className="u-container py-[var(--s6)]">
      <Breadcrumbs items={[{ label: "Documents juridiques" }, { label: doc.title }]} />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.7rem,4.2vw,2.6rem)]">{doc.title}</h1>
      <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--gris)]">Version du {LEGAL_VERSION}</p>

      <p className="mt-[var(--s4)] border border-[var(--gari)] bg-[var(--surface)] p-[var(--s4)] text-[0.95rem]">
        <strong>Document de travail.</strong> Ce texte décrit le fonctionnement réel de la
        plateforme, mais il n'a pas été validé par un juriste et ne constitue pas une validation
        juridique. Les points signalés en fin de page doivent être vérifiés avant l'ouverture au
        public.
      </p>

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
            <h2 className="font-titre text-[1.25rem]">{section.heading}</h2>
            {section.body.map((paragraph) => (
              <p key={paragraph} className="mt-[var(--s2)] text-[0.95rem] text-[var(--gris)]">
                {paragraph}
              </p>
            ))}
          </section>
        ))}

        <section className="border border-[var(--erreur)] p-[var(--s4)]">
          <h2 className="font-titre text-[1.05rem] text-[var(--erreur)]">
            <i className="fa-solid fa-triangle-exclamation mr-[var(--s2)]" aria-hidden="true" />
            À faire vérifier par un juriste
          </h2>
          <ul className="mt-[var(--s3)] space-y-[var(--s2)] text-[0.92rem] text-[var(--gris)]">
            {doc.lawyer.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </section>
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