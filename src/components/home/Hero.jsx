import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import heroVideo from "@/assets/hero-video.mp4";
import { HanlanTerm } from "@/components/HanlanTerm";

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
        <div className="min-w-0 break-normal text-justify">
          <h1 className="break-normal text-justify font-titre font-extrabold leading-[1.02] md:text-center lg:text-justify">
            <span className="block whitespace-normal text-[clamp(1.55rem,8vw,3.4rem)] md:whitespace-nowrap md:text-[clamp(1.55rem,5vw,2.4rem)] lg:text-[clamp(2rem,4vw,3.4rem)]">
              <HanlanTerm />, FLÈ GUY
            </span>
            <span className="mt-[var(--s2)] block whitespace-normal text-[clamp(0.95rem,3.2vw,1.6rem)] leading-[1.15] tracking-[0.01em]">
              LE PORC GRILLÉ QUI RASSEMBLE !
            </span>
          </h1>

          <p className="mesure mt-[var(--s4)] break-normal text-justify text-[1.05rem] text-[var(--gris)]">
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

          <ul className="mt-[var(--s4)] flex flex-wrap justify-start gap-x-[var(--s5)] gap-y-[var(--s2)] break-normal text-justify text-[0.9rem] text-[var(--gris)]">
            <li className="flex items-center gap-[var(--s2)] text-justify">
              <i className="fa-solid fa-store text-[var(--kpete)]" aria-hidden="true" />
              Retrait avec code unique
            </li>
            <li className="flex items-center gap-[var(--s2)] text-justify">
              <i className="fa-solid fa-truck text-[var(--kpete)]" aria-hidden="true" />
              Livraison dans les zones confirmées
            </li>
          </ul>
        </div>

        {/* La vidéo originale est conservée sans réencodage.
            Masquée sur petit téléphone pour garder le texte sur toute la largeur ;
            elle est à côté du texte sur tablette et grand écran. */}
        <div className="mx-auto hidden w-full max-w-[600px] border border-border bg-[var(--cendre)] md:col-start-2 md:row-start-1 md:block lg:max-w-none lg:justify-self-end">
          <video
            src={heroVideo}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            width="960"
            height="960"
            aria-label="Vidéo de plats de HANLAN et d'une bouteille fraîche"
            className="block h-auto w-full bg-[var(--cendre)]"
          />
        </div>
      </div>
    </section>
  );
}
