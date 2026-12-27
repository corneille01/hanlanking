import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Image } from "@/components/ui/image";
import { FourneePill } from "@/components/FourneePill";

export function Hero() {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  function search(event) {
    event.preventDefault();
    navigate({ to: "/vendeurs", search: { q: query.trim() || undefined } });
  }

  return (
    <section className="border-b border-[var(--filet)]">
      <div className="u-container grid items-center gap-[var(--s6)] py-[var(--s7)] lg:grid-cols-[1.02fr_1fr] lg:gap-[var(--s7)] lg:py-[var(--s8)]">
        <div className="text-center">
          <h1 className="font-titre font-extrabold leading-[1.02]">
            {/* Le nom tient sur une seule ligne sur tous les écrans ; la suite
                passe dessous, dans une taille plus réduite. */}
            <span className="hanlan-marque block whitespace-nowrap text-[clamp(1.55rem,8vw,3.4rem)]">
              HANLAN, FLÈ GUY
            </span>
            <span className="mt-[var(--s2)] block text-[clamp(0.95rem,3.2vw,1.6rem)] leading-[1.15] tracking-[0.01em]">
              LE PORC GRILLÉ QUI RASSEMBLE !
            </span>
          </h1>

          <p className="mesure mx-auto mt-[var(--s4)] text-[1.05rem] text-[var(--gris)]">
            <strong className="font-bold text-[var(--kpete)]">
              Découvrez les professionnels du porc grillé
            </strong>
            , savourez des cuissons maîtrisées et composez votre assiette avec vos
            accompagnements préférés. Commandez{" "}
            <strong className="font-bold text-[var(--kpete)]">en quelques clics</strong> et
            profitez du{" "}
            <strong className="font-bold text-[var(--kpete)]">retrait sur place ou</strong> de la{" "}
            <strong className="font-bold text-[var(--kpete)]">livraison</strong>.
          </p>

          <form
            onSubmit={search}
            className="mt-[var(--s5)] flex flex-col gap-[var(--s2)] sm:flex-row sm:justify-center"
          >
            <div className="relative flex-1">
              <i
                className="fa-solid fa-magnifying-glass absolute left-[var(--s4)] top-1/2 -translate-y-1/2 text-[var(--gris)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="field pl-[44px]"
                placeholder="Nom, métier, commune ou quartier"
                aria-label="Rechercher un professionnel"
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Rechercher
            </button>
          </form>

          <ul className="mt-[var(--s4)] flex flex-wrap justify-center gap-x-[var(--s5)] gap-y-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
            <li className="flex items-center gap-[var(--s2)]">
              <i className="fa-solid fa-store text-[var(--kpete)]" aria-hidden="true" />
              Retrait avec code unique
            </li>
            <li className="flex items-center gap-[var(--s2)]">
              <i className="fa-solid fa-truck text-[var(--kpete)]" aria-hidden="true" />
              Livraison dans les zones confirmées
            </li>
          </ul>
        </div>

        {/* La photo ne s'affiche que sur ordinateur : sur téléphone, le texte et
            la recherche doivent tenir dans le premier écran. */}
        <div className="relative hidden lg:block">
          <div className="aspect-[4/3] overflow-hidden bg-[var(--cendre-2)] lg:aspect-[5/4]">
            <Image
              src="https://media.base44.com/images/public/6b1f47313396fd1eadc954e3/e3a64571fcb9bcb4d79b61e55c7f99eb_generated_image.png"
              alt="Pièces de porc marinées sur un grill à braises, fumée et lumière chaude"
              fittingType="fill"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="absolute bottom-[var(--s4)] left-[var(--s4)]">
            <FourneePill since="mise à jour il y a 12 min" onImage />
          </div>
        </div>
      </div>
      <div className="u-container pb-[var(--s5)] text-center">
        <Link
          to="/vendeurs"
          className="inline-flex items-center gap-[var(--s2)] text-[0.95rem] font-bold text-[var(--lagune)] underline underline-offset-4"
        >
          Voir tous les professionnels
          <i className="fa-solid fa-arrow-right text-[0.75em]" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}