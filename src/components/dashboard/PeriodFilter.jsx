import { Link } from "@tanstack/react-router";

const PERIODS = [
  { key: "30d", label: "30 jours" },
  { key: "90d", label: "90 jours" },
  { key: "12m", label: "12 mois" },
  { key: "all", label: "Tout" },
];

/** Choix de la période analysée. Le paramètre reste dans l'URL. */
export function PeriodFilter({ periode }) {
  return (
    <div
      className="mt-[var(--s4)] flex flex-wrap justify-center gap-[var(--s2)]"
      role="group"
      aria-label="Période analysée"
    >
      {PERIODS.map((item) => (
        <Link
          key={item.key}
          to="/tableau-de-bord"
          search={{ periode: item.key }}
          aria-current={periode === item.key ? "true" : undefined}
          className={
            periode === item.key ? "btn btn-primary text-[0.9rem]" : "btn btn-outline text-[0.9rem]"
          }
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}