import { Link } from "@tanstack/react-router";
import { Image } from "@/components/ui/image";

const dateLabel = (date) =>
  date
    ? new Date(`${date}T12:00:00Z`).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Africa/Porto-Novo",
      })
    : "";

const RANK_COLOR = ["var(--gari)", "var(--kpete)", "var(--braise)"];

/**
 * « Les professionnels à l'honneur » : les trois premiers du classement
 * quotidien, tel qu'il a été calculé et enregistré la veille au soir.
 */
export function HonoredVendors({ data }) {
  const entries = data?.entries || [];
  const ranking = data?.ranking || null;

  return (
    <section className="u-section bg-[var(--cendre)]" aria-labelledby="honneur-titre">
      <div className="u-container">
        <p className="text-[0.8rem] font-bold uppercase tracking-[0.14em] text-[var(--gari)]">
          Classement du jour
        </p>
        <h2 id="honneur-titre" className="mt-[var(--s2)] font-titre text-[clamp(1.4rem,4vw,2rem)]">
          Les professionnels à l'honneur
        </h2>
        <p className="mx-auto mt-[var(--s2)] max-w-[620px] text-[0.95rem] text-[var(--gris)]">
          {ranking
            ? `Meilleures notes des avis vérifiés du ${dateLabel(
                new Date(new Date(`${ranking.date}T12:00:00Z`).getTime() - 86400000)
                  .toISOString()
                  .slice(0, 10),
              )}. Un avis ne compte que s'il est rattaché à une commande réellement payée.`
            : "Le classement est publié chaque matin à partir des avis vérifiés de la veille."}
        </p>

        {entries.length ? (
          <div className="mt-[var(--s5)] grid gap-[var(--s4)] sm:grid-cols-2 lg:grid-cols-3">
            {entries.map((entry, index) => (
              <article key={entry.vendor_id} className="card flex flex-col overflow-hidden">
                <div className="relative">
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[var(--cendre-2)]">
                    <Image
                      src={entry.image_url || undefined}
                      alt={entry.vendor_name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <span
                    className="absolute left-[var(--s2)] top-[var(--s2)] flex h-[34px] w-[34px] items-center justify-center font-titre text-[1rem] font-extrabold text-[var(--blanc)]"
                    style={{ background: RANK_COLOR[index] || "var(--kpete)" }}
                  >
                    {entry.rank}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-[var(--s4)]">
                  <h3 className="break-words font-titre text-[1.1rem]">{entry.vendor_name}</h3>

                  <p className="mt-[var(--s1)] text-[0.9rem] font-bold text-[var(--gari)]">
                    <i className="fa-solid fa-star mr-[4px]" aria-hidden="true" />
                    {entry.average.toLocaleString("fr-FR", { minimumFractionDigits: 1 })} / 5
                    <span className="ml-[var(--s2)] font-normal text-[var(--gris)]">
                      {entry.reviews} avis vérifié{entry.reviews > 1 ? "s" : ""}
                    </span>
                  </p>

                  {entry.commune ? (
                    <p className="mt-[var(--s1)] text-[0.85rem] text-[var(--gris)]">
                      <i className="fa-solid fa-location-dot mr-[4px]" aria-hidden="true" />
                      {entry.commune}
                    </p>
                  ) : null}

                  {entry.tagline ? (
                    <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--charbon)]">
                      {entry.tagline}
                    </p>
                  ) : null}

                  <Link
                    to="/vendeurs/$slug"
                    params={{ slug: entry.vendor_slug }}
                    className="btn btn-outline mt-[var(--s3)] w-full text-[0.9rem]"
                  >
                    Voir la fiche
                    <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="mx-auto mt-[var(--s5)] max-w-[620px] border border-[var(--filet)] bg-[var(--surface)] p-[var(--s4)] text-[0.95rem] text-[var(--gris)]">
            <i className="fa-solid fa-hourglass-half mr-[var(--s2)]" aria-hidden="true" />
            Aucun professionnel n'est encore éligible aujourd'hui : il faut un nombre suffisant
            d'avis vérifiés sur la journée précédente. Le classement revient dès que les conditions
            sont réunies.
          </p>
        )}
      </div>
    </section>
  );
}