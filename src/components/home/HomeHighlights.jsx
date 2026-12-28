import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { VendorCard } from "@/components/VendorCard";
import { VendorRow } from "@/components/home/VendorRow";
import { SectionHeading } from "@/components/SectionHeading";
import { getTrends } from "@/lib/server-fns-trends";

// Actualisation douce : le classement glisse avec le temps, sans recharger la
// page. Une requête toutes les 90 secondes suffit à l'activité de la place.
const REFRESH_MS = 90 * 1000;

const introFor = (count) =>
  count === 1
    ? "Le professionnel chez qui les clients préfèrent commander au cours des dernières 24 heures."
    : `Les ${count} professionnels chez qui les clients préfèrent commander au cours des dernières 24 heures.`;

function Trends({ entries }) {
  return (
    <section className="u-section" aria-labelledby="tendances-titre">
      <div className="u-container lg:max-w-none">
        <SectionHeading fullWidth id="tendances-titre" title="Tendances" intro={introFor(entries.length)} />
        <p className="mt-[var(--s3)] text-center text-[0.85rem] text-[var(--gris)] xl:hidden">
          <i className="fa-solid fa-arrows-left-right mr-[var(--s1)]" aria-hidden="true" />
          Faites glisser vers la droite ou la gauche pour voir les autres cartes.
        </p>
        {/* Mêmes cartes, mêmes largeurs et même défilement que la section
            « Professionnels à découvrir ». */}
        <div className="mt-[var(--s5)] flex snap-x snap-mandatory gap-[var(--s4)] overflow-x-auto pb-[var(--s2)]">
          {entries.map((vendor) => (
            <div
              key={vendor.slug}
              className="w-full min-w-0 shrink-0 snap-start sm:w-[calc((100%_-_var(--s4))_/_2)] xl:w-[calc((100%_-_2_*_var(--s4))_/_3)]"
            >
              <VendorCard vendor={vendor} />
            </div>
          ))}
        </div>
        <div className="mt-[var(--s5)] flex justify-center">
          <Link to="/vendeurs" className="btn btn-outline">
            <i className="fa-solid fa-list" aria-hidden="true" />
            Tout l'annuaire
          </Link>
        </div>
      </div>
    </section>
  );
}

/**
 * Affiche TENDANCES dès qu'un point de vente a honoré une commande sur les
 * dernières 24 heures, et « Professionnels à découvrir » sinon. Jamais les deux.
 */
export function HomeHighlights({ initialTrends, vendors }) {
  const refresh = useServerFn(getTrends);
  const [entries, setEntries] = useState(initialTrends || []);

  useEffect(() => {
    setEntries(initialTrends || []);
  }, [initialTrends]);

  useEffect(() => {
    let alive = true;
    const tick = () => {
      refresh()
        .then((result) => {
          if (alive) setEntries(result.entries || []);
        })
        .catch(() => null);
    };
    const timer = setInterval(tick, REFRESH_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [refresh]);

  if (entries.length) return <Trends entries={entries} />;
  return <VendorRow vendors={vendors} />;
}