import { createFileRoute, Link } from "@tanstack/react-router";
import { listLexicon } from "@/lib/server-fns";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { StructuredData } from "@/components/StructuredData";
import { HanlanHistory } from "@/components/hanlan/HanlanHistory";
import { HanlanDictionary } from "@/components/hanlan/HanlanDictionary";
import { HanlanTerm } from "@/components/HanlanTerm";

export const Route = createFileRoute("/_site/hanlan")({
  loader: () => listLexicon(),
  head: () => ({
    meta: [
      { title: "HANLAN : histoire et dictionnaire — HANLAN BÉNIN" },
      {
        name: "description",
        content:
          "L'histoire du HANLAN, le porc grillé de Porto-Novo, et le dictionnaire de ses mots : kpètè, kpètèssin, akassa, piron.",
      },
    ],
  }),
  component: HanlanPage,
});

function HanlanPage() {
  const { terms } = Route.useLoaderData();

  return (
    <div className="u-container py-[var(--s6)]">
      <Breadcrumbs items={[{ label: "Hanlan : histoire et dictionnaire" }]} />

      <h1 className="equilibre mt-[var(--s3)] font-titre text-[clamp(1.9rem,4.6vw,3rem)]">
        <HanlanTerm /> : histoire et dictionnaire
      </h1>
      <p className="justifie mesure mt-[var(--s3)] text-[1.05rem] text-[var(--gris)]">
        Une seule page pour comprendre le plat, son vocabulaire et les statuts affichés sur les
        fiches. L'histoire d'un côté, les mots de l'autre.
      </p>

      <div className="mt-[var(--s5)]">
        <nav aria-label="Sommaire" className="flex flex-wrap gap-[var(--s2)]">
          <a href="#histoire" className="btn btn-outline text-[0.85rem]">
            L'histoire
          </a>
          <a href="#dictionnaire" className="btn btn-outline text-[0.85rem]">
            Le dictionnaire
          </a>
        </nav>
      </div>

      <div id="histoire" className="mt-[var(--s6)] scroll-mt-[84px]">
        <HanlanHistory />
      </div>

      <div id="dictionnaire" className="mt-[var(--s7)] scroll-mt-[84px] border-t border-[var(--filet)] pt-[var(--s5)]">
        <HanlanDictionary terms={terms} />
      </div>

      <p className="mt-[var(--s5)] border border-[var(--filet)] p-[var(--s3)] text-[0.85rem] text-[var(--gris)]">
        Statut éditorial : contenu en attente de relecture par des locuteurs du goun, du fon et du
        yoruba. Aucune traduction automatique n'est publiée.
      </p>

      <div className="mt-[var(--s6)] border-t border-[var(--filet)] pt-[var(--s5)]">
        <Link to="/vendeurs" className="btn btn-primary">
          Voir les professionnels
        </Link>
      </div>

      <StructuredData
        build={(origin) => ({
          "@context": "https://schema.org",
          "@type": "DefinedTermSet",
          name: "HANLAN : histoire et dictionnaire",
          url: `${origin}/hanlan`,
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
