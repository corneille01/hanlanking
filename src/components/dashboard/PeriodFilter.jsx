import { Link, useNavigate } from "@tanstack/react-router";
import { PERIODS } from "@/lib/period";

/**
 * Filtre de période commun aux tableaux de bord : périodes usuelles plus une
 * période personnalisée avec dates de début et de fin. L'état reste dans l'URL.
 */
export function PeriodFilter({ periode, du, au, path }) {
  const navigate = useNavigate();

  const setCustom = (key, value) => {
    navigate({
      to: path,
      replace: true,
      search: (previous) => ({ ...previous, periode: "custom", [key]: value || undefined }),
    });
  };

  return (
    <div className="mt-[var(--s4)]">
      <div
        className="flex flex-wrap justify-center gap-[var(--s2)]"
        role="group"
        aria-label="Période analysée"
      >
        {PERIODS.map((item) => (
          <Link
            key={item.key}
            to={path}
            search={(previous) => ({
              ...previous,
              periode: item.key,
              du: undefined,
              au: undefined,
            })}
            aria-current={periode === item.key ? "true" : undefined}
            className={
              periode === item.key
                ? "btn btn-primary text-[0.85rem]"
                : "btn btn-outline text-[0.85rem]"
            }
          >
            {item.label}
          </Link>
        ))}
        <Link
          to={path}
          search={(previous) => ({ ...previous, periode: "custom" })}
          aria-current={periode === "custom" ? "true" : undefined}
          className={
            periode === "custom"
              ? "btn btn-primary text-[0.85rem]"
              : "btn btn-outline text-[0.85rem]"
          }
        >
          <i className="fa-solid fa-calendar-days" aria-hidden="true" />
          Personnalisée
        </Link>
      </div>

      {periode === "custom" ? (
        <div className="mx-auto mt-[var(--s3)] flex max-w-[520px] flex-wrap items-end justify-center gap-[var(--s2)]">
          <label className="text-[0.85rem]">
            <span className="font-bold">Du</span>
            <input
              type="date"
              value={du || ""}
              className="field mt-[2px]"
              onChange={(event) => setCustom("du", event.target.value)}
            />
          </label>
          <label className="text-[0.85rem]">
            <span className="font-bold">Au</span>
            <input
              type="date"
              value={au || ""}
              className="field mt-[2px]"
              onChange={(event) => setCustom("au", event.target.value)}
            />
          </label>
        </div>
      ) : null}
    </div>
  );
}