import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import hero400 from "@/assets/hero-400.webp";
import hero560 from "@/assets/hero-560.webp";
import hero960 from "@/assets/hero-960.webp";
import heroFixe from "@/assets/hero-fixe.webp";

export function Hero() {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  function search(event) {
    event.preventDefault();
    navigate({ to: "/vendeurs", search: { q: query.trim() || undefined } });
  }

  return (
    <section className="border-b border-[var(--filet)]">
      <div className="u-container grid items-center gap-[var(--s5)] py-[var(--s7)] md:grid-cols-[1.1fr_0.9fr] lg:grid-cols-[1.02fr_1fr] lg:gap-[var(--s7)] lg:py-[var(--s8)] 2xl:max-w-[1440px]">
        <div className="min-w-0 text-center md:text-left">
          <h1 className="break-normal text-center font-titre font-extrabold leading-[1.02] md:text-left">
            <span className="hanlan-marque block whitespace-normal text-[clamp(1.55rem,8vw,3.4rem)]">
              HANLAN, FLÈ GUY
            </span>
            <span className="mt-[var(--s2)] block text-[clamp(0.95rem,3.2vw,1.6rem)] leading-[1.15] tracking-[0.01em]">
              LE PORC GRILLÉ QUI RASSEMBLE !
            </span>
          </h1>

          <p className="mesure mx-auto mt-[var(--s4)] text-center text-[1.05rem] text-[var(--gris)] md:text-left lg:mx-0">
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
            className="mx-auto mt-[var(--s5)] flex w-full max-w-[640px] flex-col gap-[var(--s2)] sm:flex-row sm:justify-center md:mx-0 md:justify-start"
          >
            <div className="relative min-w-0 flex-1">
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

          <ul className="mt-[var(--s4)] flex flex-wrap justify-center gap-x-[var(--s5)] gap-y-[var(--s2)] text-[0.9rem] text-[var(--gris)] md:justify-start">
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

        {/* WebP animé avec transparence, sans fond de couleur ajouté par le site.
            Masqué sur petit téléphone pour laisser au texte sa pleine largeur ;
            il se place sous le texte sur tablette et à côté sur grand écran. */}
        <picture className="mx-auto hidden w-full max-w-[600px] md:col-start-2 md:row-start-1 md:block lg:max-w-none lg:justify-self-end">
          <source media="(prefers-reduced-motion: reduce)" srcSet={heroFixe} />
          <img
            src={hero960}
            srcSet={`${hero400} 400w, ${hero560} 560w, ${hero960} 960w`}
            sizes="(min-width: 1536px) 680px, (min-width: 1024px) 50vw, (min-width: 768px) 560px"
            width="960"
            height="837"
            alt="Assiettes de porc grillé, sauce, akassa et bouteille fraîche"
            decoding="async"
            className="block h-auto w-full"
          />
        </picture>
      </div>
    </section>
  );
}
