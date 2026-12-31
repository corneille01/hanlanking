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
      <div className="u-container grid grid-cols-[1fr_1fr] content-center items-center gap-x-[var(--s3)] gap-y-[var(--s4)] py-[var(--s6)] sm:gap-x-[var(--s5)] lg:grid-cols-[1.02fr_1fr] lg:gap-x-[var(--s7)] lg:py-[var(--s8)] 2xl:max-w-[1440px]">
          <h1 className="col-span-2 text-center lg:col-span-1 lg:col-start-1 font-titre font-extrabold leading-[1.02]">
            {/* Le nom tient sur une seule ligne sur tous les écrans ; la suite
                passe dessous, dans une taille plus réduite. */}
            <span className="hanlan-marque block whitespace-nowrap text-[clamp(1.55rem,8vw,3.4rem)]">
              HANLAN, FLÈ GUY
            </span>
            <span className="mt-[var(--s2)] block text-[clamp(0.95rem,3.2vw,1.6rem)] leading-[1.15] tracking-[0.01em]">
              LE PORC GRILLÉ QUI RASSEMBLE !
            </span>
          </h1>

          <p className="mesure col-start-1 mx-auto text-center text-[0.9rem] text-[var(--gris)] sm:text-[1.05rem]">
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
            className="col-span-2 flex flex-col gap-[var(--s2)] sm:flex-row sm:justify-center lg:col-span-1 lg:col-start-1"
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

          <ul className="col-span-2 flex lg:col-span-1 lg:col-start-1 flex-wrap justify-center gap-x-[var(--s5)] gap-y-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
            <li className="flex items-center gap-[var(--s2)]">
              <i className="fa-solid fa-store text-[var(--kpete)]" aria-hidden="true" />
              Retrait avec code unique
            </li>
            <li className="flex items-center gap-[var(--s2)]">
              <i className="fa-solid fa-truck text-[var(--kpete)]" aria-hidden="true" />
              Livraison dans les zones confirmées
            </li>
          </ul>
        {/* WebP animé à fond transparent : lecture automatique et en boucle partout.
            Image fixe si la personne a demandé moins d'animations. */}
        <picture className="col-start-2 row-start-2 lg:row-span-4 lg:row-start-1">
          <source media="(prefers-reduced-motion: reduce)" srcSet={heroFixe} />
          <img
            src={hero960}
            srcSet={`${hero400} 400w, ${hero560} 560w, ${hero960} 960w`}
            sizes="(min-width: 1536px) 680px, (min-width: 1024px) 50vw, 50vw"
            width="960"
            height="837"
            alt="Assiettes de porc grillé, sauce, akassa et bouteille fraîche"
            className="h-auto w-full"
          />
        </picture>
      </div>
    </section>
  );
}