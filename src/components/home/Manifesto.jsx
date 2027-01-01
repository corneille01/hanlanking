import { Image } from "@/components/ui/image";
import { HanlanTerm } from "@/components/HanlanTerm";

export function Manifesto() {
  return (
    <section className="border-y border-[var(--filet)] bg-[var(--cendre)]">
      <div className="u-container grid gap-[var(--s6)] py-[var(--s7)] lg:grid-cols-[1fr_1.05fr] lg:items-center lg:py-[var(--s8)]">
        <div className="order-2 lg:order-1">
          <h2 className="equilibre font-titre text-[clamp(1.2rem,2.4vw,1.65rem)] font-extrabold uppercase leading-[1.2]">
            Une spécialité fortement associée à Porto-Novo, partagée bien au-delà.
          </h2>
          <p className="mesure mt-[var(--s4)] text-[var(--gris)]">
            <HanlanTerm /> désigne le porc grillé et les métiers qui l'accompagnent : la braise, la
            découpe, les accompagnements comme l'akassa et le piron, les sauces dont le kpètè,
            dont chaque vendeur déclare sa composition.
          </p>
          <p className="mesure mt-[var(--s3)] text-[var(--gris)]">
            La plateforme ne revendique aucune exclusivité d'origine et ne délivre aucun avis
            sanitaire. Elle donne à voir les professionnels, leurs pratiques déclarées et leurs
            lieux, avec la source et la date de chaque information.
          </p>
          <a href="/hanlan" className="btn btn-primary mt-[var(--s5)]">
            Lire la fiche patrimoine
          </a>
        </div>
        <div className="order-1 aspect-[3/2] overflow-hidden bg-[var(--surface)] lg:order-2">
          <Image
            src="https://base44.app/api/apps/6b1f47313396fd1eadc954e3/files/mp/public/6b1f47313396fd1eadc954e3/e3ce2213d0a1f7f77f9c6ef0ca52fd08_statue-porto-novo.png"
            alt="Statue monumentale de Porto-Novo sous un ciel doré au coucher du soleil"
            fittingType="fit"
            className="h-full w-full object-contain"
          />
        </div>
      </div>
    </section>
  );
}
