import { Image } from "@/components/ui/image";

export function Manifesto() {
  return (
    <section className="border-y border-[var(--filet)] bg-[var(--cendre-2)]">
      <div className="u-container grid gap-[var(--s6)] py-[var(--s7)] lg:grid-cols-[1fr_1.05fr] lg:items-center lg:py-[var(--s8)]">
        <div className="order-2 lg:order-1">
          <p className="text-[0.9rem] font-bold text-[var(--gris)]">Le plat et son vocabulaire</p>
          <h2 className="equilibre mt-[var(--s3)] font-titre text-[clamp(1.7rem,3.6vw,2.5rem)]">
            Une spécialité fortement associée à Porto-Novo, partagée bien au-delà.
          </h2>
          <p className="mesure mt-[var(--s4)] text-[var(--gris)]">
            Le hanlan désigne le porc grillé et les métiers qui l'accompagnent : la braise, la
            découpe, les accompagnements comme l'akassa et le piron, les sauces dont le kpètè,
            dont chaque vendeur déclare sa composition.
          </p>
          <p className="mesure mt-[var(--s3)] text-[var(--gris)]">
            La plateforme ne revendique aucune exclusivité d'origine et ne délivre aucun avis
            sanitaire. Elle donne à voir les professionnels, leurs pratiques déclarées et leurs
            lieux, avec la source et la date de chaque information.
          </p>
          <a href="/le-hanlan" className="btn btn-primary mt-[var(--s5)]">
            Lire la fiche patrimoine
          </a>
        </div>
        <div className="order-1 aspect-[3/2] overflow-hidden bg-[var(--surface)] lg:order-2">
          <Image
            src="https://media.base44.com/images/public/6b1f47313396fd1eadc954e3/8266831e0117a34d0db508810df2cc01_generated_image.png"
            alt="Rue de Porto-Novo à l'heure dorée, façades colorées et activité de marché"
            fittingType="fill"
            className="h-full w-full object-cover"
          />
        </div>
      </div>
    </section>
  );
}