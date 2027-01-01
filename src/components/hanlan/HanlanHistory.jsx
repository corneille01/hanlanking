import { Link } from "@tanstack/react-router";
import { Image } from "@/components/ui/image";
import { HanlanText } from "@/components/HanlanTerm";

/** L'histoire du hanlan, ses statuts et ses limites, sans revendication d'exclusivité. */
export function HanlanHistory() {
  return (
    <section aria-labelledby="histoire-titre">
      <h2 id="histoire-titre" className="font-titre text-[1.5rem]">
        L'histoire
      </h2>
      <p className="justifie mesure mt-[var(--s2)] text-[1.05rem] text-[var(--gris)]">
        <HanlanText>Le hanlan désigne le porc grillé et la vie qui l'entoure : la braise, la découpe, les
        accompagnements, les sauces, les horaires de fin de journée. La plateforme le présente comme
        une pratique culinaire porto-novienne largement partagée, sans revendiquer d'exclusivité
        d'origine : d'autres villes en consomment et en préparent.</HanlanText>
      </p>

      <div className="mt-[var(--s4)] aspect-[16/7] overflow-hidden bg-[var(--cendre-2)]">
        <Image
          src="https://media.base44.com/images/public/6b1f47313396fd1eadc954e3/8266831e0117a34d0db508810df2cc01_generated_image.png"
          alt="Rue de Porto-Novo à l'heure dorée, façades colorées et activité de marché"
          fittingType="fill"
          className="h-full w-full object-cover"
        />
      </div>

      <div className="mt-[var(--s5)] grid gap-[var(--s4)] lg:grid-cols-2">
        <div className="card p-[var(--s4)]">
          <h3 className="font-titre text-[1.1rem]">Les statuts, expliqués</h3>
          <ul className="mt-[var(--s3)] space-y-[var(--s3)] text-[0.95rem]">
            <li>
              <strong>Profil référencé.</strong> Informations déclarées par le professionnel, avec une
              date de mise à jour. Elles n'ont pas encore été contrôlées.
            </li>
            <li>
              <strong>Profil vérifié.</strong> Identité, existence de l'activité, adresse et téléphone
              vérifiés par l'équipe, avec un périmètre et une date. Le badge expire et peut être
              retiré.
            </li>
          </ul>
        </div>

        <div className="border border-[var(--erreur)] p-[var(--s4)]">
          <h3 className="font-titre text-[1.05rem] text-[var(--erreur)]">
            <i className="fa-solid fa-triangle-exclamation mr-[var(--s2)]" aria-hidden="true" />
            Ce que la plateforme ne fait pas
          </h3>
          <ul className="mt-[var(--s3)] space-y-[var(--s2)] text-[0.92rem] text-[var(--gris)]">
            <li>Elle ne délivre aucune certification sanitaire et ne contrôle pas les cuisines.</li>
            <li>Elle ne remplace pas les autorités vétérinaires et sanitaires compétentes.</li>
            <li>Elle ne publie aucun avis de notation public.</li>
            <li>Elle ne présente aucun partenariat institutionnel non confirmé par écrit.</li>
          </ul>
        </div>
      </div>

      <div className="mt-[var(--s4)] flex flex-wrap gap-[var(--s2)]">
        <Link to="/vendeurs" className="btn btn-primary">
          Voir les professionnels
        </Link>
        <Link to="/hanlan" hash="dictionnaire" className="btn btn-outline">
          Aller au dictionnaire
        </Link>
      </div>
    </section>
  );
}
