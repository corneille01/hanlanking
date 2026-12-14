import { createFileRoute, Link } from "@tanstack/react-router";
import { Image } from "@/components/ui/image";

export const Route = createFileRoute("/_site/le-hanlan")({
  head: () => ({
    meta: [
      { title: "Le hanlan : le plat, le vocabulaire et les statuts — HANLAN BÉNIN" },
      {
        name: "description",
        content:
          "Comprendre le hanlan, son vocabulaire (akassa, piron, kpètè), les statuts de profil de la plateforme et ce que le badge vérifié ne garantit pas.",
      },
    ],
  }),
  component: HanlanPage,
});

const VOCABULAIRE = [
  {
    terme: "Hanlan",
    definition:
      "Nom employé pour le porc grillé et l'ensemble des métiers qui l'entourent. Le sens exact, l'orthographe et les variantes régionales doivent être validés par des locuteurs.",
  },
  {
    terme: "Akassa",
    definition:
      "Pâte de maïs fermentée, servie en accompagnement. Présente ou non selon le vendeur : elle n'est jamais imposée dans une commande.",
  },
  {
    terme: "Piron",
    definition:
      "Accompagnement proposé par certains vendeurs. La composition et la dénomination sont à confirmer localement.",
  },
  {
    terme: "Kpètè",
    definition:
      "Sauce traditionnellement à base de sang, dont la composition varie. Chaque vendeur déclare la sienne sur sa fiche ; la plateforme ne décrit que ce qui est déclaré.",
  },
  {
    terme: "Braisé, grillé, frit",
    definition:
      "Modes de cuisson. La préparation grillée est mise en avant lorsqu'elle correspond à l'offre habituelle ; la friture n'apparaît que si le vendeur la propose.",
  },
];

function HanlanPage() {
  return (
    <div className="u-container py-[var(--s6)]">
      <nav aria-label="Fil d'Ariane" className="text-[0.9rem] text-[var(--gris)]">
        <Link to="/" className="hover:underline">
          Accueil
        </Link>
        <span aria-hidden="true"> / </span>
        <span>Le hanlan</span>
      </nav>

      <h1 className="equilibre mt-[var(--s3)] font-titre text-[clamp(1.9rem,4.6vw,3rem)]">
        Le hanlan, une spécialité fortement associée à Porto-Novo
      </h1>
      <p className="mesure mt-[var(--s4)] text-[1.05rem] text-[var(--gris)]">
        Le hanlan désigne le porc grillé et la vie qui l'entoure : la braise, la découpe, les
        accompagnements, les sauces, les horaires de fin de journée. La plateforme le présente comme
        une pratique culinaire porto-novienne largement partagée, sans revendiquer d'exclusivité
        d'origine : d'autres villes en consomment et en préparent.
      </p>

      <div className="mt-[var(--s5)] aspect-[16/7] overflow-hidden bg-[var(--cendre-2)]">
        <Image
          src="https://media.base44.com/images/public/6b1f47313396fd1eadc954e3/8266831e0117a34d0db508810df2cc01_generated_image.png"
          alt="Rue de Porto-Novo à l'heure dorée, façades colorées et activité de marché"
          fittingType="fill"
          className="h-full w-full object-cover"
        />
      </div>

      <div className="mt-[var(--s6)] grid gap-[var(--s6)] lg:grid-cols-[1.3fr_1fr] lg:items-start">
        <section aria-labelledby="vocabulaire-titre">
          <h2 id="vocabulaire-titre" className="font-titre text-[1.5rem]">
            Le vocabulaire, sans approximation
          </h2>
          <p className="mt-[var(--s2)] text-[var(--gris)]">
            Ces définitions sont des points de départ, pas des vérités définitives. Elles sont
            publiées pour être relues, corrigées et validées par des personnes ressources.
          </p>
          <dl className="mt-[var(--s4)] divide-y divide-[var(--filet)] border-y border-[var(--filet)]">
            {VOCABULAIRE.map((item) => (
              <div key={item.terme} className="py-[var(--s3)]">
                <dt className="font-titre text-[1.05rem] font-bold">{item.terme}</dt>
                <dd className="mt-[var(--s1)] text-[0.95rem] text-[var(--gris)]">{item.definition}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-[var(--s3)] border border-[var(--filet)] p-[var(--s3)] text-[0.85rem] text-[var(--gris)]">
            Statut éditorial : contenu en attente de relecture par des locuteurs du goun, du fon et du
            yoruba. Aucune traduction automatique n'est publiée.
          </p>
        </section>

        <aside className="space-y-[var(--s4)]">
          <section id="statuts" className="card p-[var(--s4)]">
            <h2 className="font-titre text-[1.15rem]">Les statuts, expliqués</h2>
            <ul className="mt-[var(--s3)] space-y-[var(--s3)] text-[0.95rem]">
              <li>
                <strong>Profil référencé.</strong> Informations déclarées par le professionnel, avec
                une date de mise à jour. Elles n'ont pas encore été contrôlées.
              </li>
              <li>
                <strong>Profil vérifié.</strong> Identité, existence de l'activité, adresse et
                téléphone vérifiés par l'équipe, avec un périmètre et une date. Le badge expire et
                peut être retiré.
              </li>
            </ul>
          </section>

          <section className="border border-[var(--erreur)] p-[var(--s4)]">
            <h2 className="font-titre text-[1.05rem] text-[var(--erreur)]">
              <i className="fa-solid fa-triangle-exclamation mr-[var(--s2)]" aria-hidden="true" />
              Ce que la plateforme ne fait pas
            </h2>
            <ul className="mt-[var(--s3)] space-y-[var(--s2)] text-[0.92rem] text-[var(--gris)]">
              <li>Elle ne délivre aucune certification sanitaire et ne contrôle pas les cuisines.</li>
              <li>Elle ne remplace pas les autorités vétérinaires et sanitaires compétentes.</li>
              <li>Elle ne publie aucun avis de notation public.</li>
              <li>Elle ne présente aucun partenariat institutionnel non confirmé par écrit.</li>
            </ul>
          </section>

          <section className="card p-[var(--s4)]">
            <h2 className="font-titre text-[1.05rem]">Contient du porc</h2>
            <p className="mt-[var(--s3)] text-[0.92rem] text-[var(--gris)]">
              Chaque article le signale explicitement. La plateforme est ouverte à tous ; aucun
              contenu alimentaire n'est imposé en dehors des pages qui concernent le hanlan.
            </p>
          </section>
        </aside>
      </div>

      <div className="mt-[var(--s7)] border-t border-[var(--filet)] pt-[var(--s5)]">
        <Link to="/vendeurs" className="btn btn-primary">
          Voir les professionnels
        </Link>
      </div>
    </div>
  );
}