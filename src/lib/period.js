/**
 * Périodes d'analyse partagées par tous les tableaux de bord.
 *
 * Toutes les bornes sont calculées dans le fuseau du Bénin (UTC+1, sans heure
 * d'été) : la journée commence et finit à la même heure pour le professionnel
 * et pour le serveur, quel que soit le fuseau du navigateur.
 */
const OFFSET_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const toLocal = (date) => new Date(date.getTime() + OFFSET_MS);
const toUtc = (date) => new Date(date.getTime() - OFFSET_MS);

const startOfDay = (date) => {
  const local = toLocal(date);
  local.setUTCHours(0, 0, 0, 0);
  return toUtc(local);
};

const addDays = (date, days) => new Date(date.getTime() + days * DAY_MS);

const startOfWeek = (date) => {
  const day = startOfDay(date);
  const weekday = (toLocal(day).getUTCDay() + 6) % 7; // lundi = 0
  return addDays(day, -weekday);
};

const startOfMonth = (date) => {
  const local = toLocal(startOfDay(date));
  local.setUTCDate(1);
  return toUtc(local);
};

const startOfYear = (date) => {
  const local = toLocal(startOfDay(date));
  local.setUTCMonth(0, 1);
  return toUtc(local);
};

const endOfDay = (date) => new Date(startOfDay(date).getTime() + DAY_MS - 1);

export const PERIODS = [
  { key: "today", label: "Aujourd'hui" },
  { key: "yesterday", label: "Hier" },
  { key: "7d", label: "7 derniers jours" },
  { key: "30d", label: "30 derniers jours" },
  { key: "week", label: "Cette semaine" },
  { key: "lastweek", label: "Semaine précédente" },
  { key: "month", label: "Ce mois" },
  { key: "lastmonth", label: "Mois précédent" },
  { key: "year", label: "Cette année" },
  { key: "all", label: "Depuis le début" },
];

export const PERIOD_KEYS = [...PERIODS.map((item) => item.key), "custom"];

export const DEFAULT_PERIOD = "30d";

/** Lit les paramètres d'URL et retombe sur une période connue. */
export function readPeriodSearch(search = {}) {
  const periode =
    typeof search.periode === "string" && PERIOD_KEYS.includes(search.periode)
      ? search.periode
      : DEFAULT_PERIOD;
  const du = typeof search.du === "string" && /^\d{4}-\d{2}-\d{2}$/.test(search.du)
    ? search.du
    : undefined;
  const au = typeof search.au === "string" && /^\d{4}-\d{2}-\d{2}$/.test(search.au)
    ? search.au
    : undefined;
  return { periode, du, au };
}

/**
 * Bornes réelles de la période : { from, to, label } en ISO UTC.
 * `from` et `to` valent null pour « depuis le début ».
 */
export function resolvePeriod({ periode = DEFAULT_PERIOD, du, au } = {}, now = new Date()) {
  const today = startOfDay(now);

  switch (periode) {
    case "today":
      return { from: today.toISOString(), to: now.toISOString(), label: "Aujourd'hui" };
    case "yesterday":
      return {
        from: addDays(today, -1).toISOString(),
        to: new Date(today.getTime() - 1).toISOString(),
        label: "Hier",
      };
    case "7d":
      return {
        from: addDays(today, -6).toISOString(),
        to: now.toISOString(),
        label: "7 derniers jours",
      };
    case "week":
      return { from: startOfWeek(now).toISOString(), to: now.toISOString(), label: "Cette semaine" };
    case "lastweek": {
      const monday = startOfWeek(now);
      return {
        from: addDays(monday, -7).toISOString(),
        to: new Date(monday.getTime() - 1).toISOString(),
        label: "Semaine précédente",
      };
    }
    case "month":
      return { from: startOfMonth(now).toISOString(), to: now.toISOString(), label: "Ce mois" };
    case "lastmonth": {
      const first = startOfMonth(now);
      return {
        from: startOfMonth(addDays(first, -1)).toISOString(),
        to: new Date(first.getTime() - 1).toISOString(),
        label: "Mois précédent",
      };
    }
    case "year":
      return { from: startOfYear(now).toISOString(), to: now.toISOString(), label: "Cette année" };
    case "custom": {
      const start = du ? startOfDay(new Date(`${du}T00:00:00Z`)) : null;
      const end = au ? endOfDay(new Date(`${au}T00:00:00Z`)) : null;
      if (!start && !end) {
        return {
          from: addDays(today, -29).toISOString(),
          to: now.toISOString(),
          label: "30 derniers jours",
        };
      }
      // Une seule date saisie suffit : l'autre borne est complétée.
      const from = start || addDays(end, -29);
      const to = end ? (end > now ? now : end) : now;
      return {
        from: from.toISOString(),
        to: to.toISOString(),
        label: "Période personnalisée",
      };
    }
    case "all":
      return { from: null, to: null, label: "Depuis le début" };
    case "30d":
    default:
      return {
        from: addDays(today, -29).toISOString(),
        to: now.toISOString(),
        label: "30 derniers jours",
      };
  }
}

/** Même durée, juste avant la période : sert aux comparaisons. */
export function previousPeriod({ from, to }) {
  if (!from || !to) return { from: null, to: null };
  const start = new Date(from).getTime();
  const end = new Date(to).getTime();
  const length = Math.max(0, end - start);
  return {
    from: new Date(start - length - 1).toISOString(),
    to: new Date(start - 1).toISOString(),
  };
}

const dateLabel = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Porto-Novo",
});

/** « 1 janv. 2026 → 27 déc. 2026 », bornes réellement appliquées. */
export function periodLabel({ from, to }) {
  if (!from || !to) return "Depuis le début";
  return `${dateLabel.format(new Date(from))} → ${dateLabel.format(new Date(to))}`;
}

/** Date ISO vers la valeur attendue par un champ <input type="date">. */
export function toDateInput(iso) {
  if (!iso) return "";
  return toLocal(new Date(iso)).toISOString().slice(0, 10);
}

/** Écart relatif en pourcentage, sans division par zéro. */
export function deltaPercent(current, previous) {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 100);
}