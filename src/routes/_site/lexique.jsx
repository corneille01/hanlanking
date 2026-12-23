import { createFileRoute, Link } from "@tanstack/react-router";
import { Image } from "@/components/ui/image";
import { listLexicon } from "@/lib/server-fns";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { StructuredData } from "@/components/StructuredData";

export const Route = createFileRoute("/_site/lexique")({
  loader: () => listLexicon(),
  head: () => ({
    meta: [
      { title: "Lexique du hanlan : kpètè, kpètèssin, akassa, piron — HANLAN BÉNIN" },
      {
        name: "description",
        content:
          "Les mots du hanlan expliqués simplement : kpètè, kpètèssin, akassa, piron, atan. Définitions publiées pour être relues et corrigées par des locuteurs.",
      },
    ],
    links: [{ rel: "canonical", href: "/lexique" }],
  }),
  component: LexiconPage,
});

function LexiconPage() {
  const { terms } = Route.useLoaderData();

  return (
    <div className="u-container py-[var(--s6)]">
      <Breadcrumbs items={[{ label: "Lexique" }]} />

      <h1 className="equilibre mt-[var(--s3)] font-titre text-[clamp(1.9rem,4.6vw,3rem)]">
        Le lexique du hanlan
      </h1>
      <p className="justifie mesure mt-[var(--s3)] text-[1.05rem] text-[var(--gris)]">
        Comprendre ce que l'on commande commence par les mots. Chaque terme est présenté avec sa
        langue d'origine, son sens et son usage culinaire. Ces définitions sont publiées pour être
        relues, corrigées et validées par des personnes ressources : elles ne prétendent pas être
        définitives.
      </p>

      {terms.length ? (
        <ul className="mt-[var(--s5)] grid gap-[var(--s4)] sm:grid-cols-2">
          {terms.map((term) => (
            <li key={term.id} className="card flex gap-[var(--s3)] p-[var(--s4)]">
              <div className="h-[72px] w-[72px] shrink-0 overflow-hidden border border-[var(--filet)] bg-[var(--cendre-2)]">
                {term.image_url ? (
                  <Image
                    src={term.image_url}
                    alt={term.image_alt || term.term}
                    fittingType="fill"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span
                    className="flex h-full w-full items-center justify-center font-titre text-[1.6rem] text-[var(--kpete)]"
                    aria-hidden="true"
                  >
                    {term.term?.slice(0, 1)}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <h2 className="font-titre text-[1.2rem]">{term.term}</h2>
                {term.language ? (
                  <p className="text-[0.8rem] uppercase tracking-[0.08em] text-[var(--gris)]">
                    {term.language}
                  </p>
                ) : null}
                <p className="mt-[var(--s2)] font-bold">{term.meaning}</p>
                {term.description ? (
                  <p className="justifie mt-[var(--s1)] text-[0.92rem] text-[var(--gris)]">
                    {term.description}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-[var(--s5)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
          Le lexique est en cours de préparation.
        </p>
      )}

      <div className="mt-[var(--s6)] flex flex-wrap items-center gap-[var(--s3)] border-t border-[var(--filet)] pt-[var(--s5)]">
        <Link to="/vendeurs" className="btn btn-primary">
          Voir les professionnels
        </Link>
        <Link to="/le-hanlan" className="btn btn-outline">
          Comprendre le hanlan
        </Link>
      </div>

      <StructuredData
        build={(origin) => ({
          "@context": "https://schema.org",
          "@type": "DefinedTermSet",
          name: "Lexique du hanlan",
          url: `${origin}/lexique`,
          hasDefinedTerm: terms.map((term) => ({
            "@type": "DefinedTerm",
            name: term.term,
            description: [term.meaning, term.description].filter(Boolean).join(" "),
            inLanguage: term.language || "fr",
          })),
        })}
      />
    </div>
  );
}