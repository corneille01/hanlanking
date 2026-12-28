/**
 * Horaires d'ouverture des points de vente.
 *
 * Le professionnel ne saisit plus son horaire en texte libre : le formulaire
 * enregistre une valeur normalisée « 11:00 - 22:00 ». Le statut « ouvert » ou
 * « fermé » affiché sur les fiches est calculé à partir de cette valeur et des
 * jours de fermeture, à l'heure du Bénin (UTC+1, sans changement d'heure).
 */

// Accepte le format enregistré (« 11:00 - 22:00 ») comme les horaires écrits
// librement auparavant (« 12 h – 22 h », « 18 h – 23 h 30 », « 11H 12H »).
const TOKEN = /(\d{1,2})\s*[:hH]\s*(\d{1,2})?/g;

/** Deux premiers horaires trouvés → { open, close } en minutes. */
export function parseHours(value) {
  const text = String(value || "");
  const found = [];
  TOKEN.lastIndex = 0;
  let match = TOKEN.exec(text);
  while (match && found.length < 2) {
    const hours = Number(match[1]);
    const minutes = match[2] ? Number(match[2]) : 0;
    if (hours <= 24 && minutes <= 59) found.push(hours * 60 + minutes);
    match = TOKEN.exec(text);
  }
  if (found.length < 2) return null;
  return { open: found[0], close: found[1] };
}

/** « 22 h » ou « 23 h 30 » à partir d'un nombre de minutes. */
const clock = (minutes) =>
  minutes % 60 === 0
    ? `${minutes / 60} h`
    : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;

/** Horodatage dont les getters locaux donnent l'heure du Bénin. */
export function beninDate(date = new Date()) {
  return new Date(date.getTime() + 3600000 + date.getTimezoneOffset() * 60000);
}

const DAY_NAMES = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

export const closedDaysOf = (value) =>
  String(value || "")
    .split(",")
    .map((day) => day.trim().toLowerCase())
    .filter(Boolean);

/** Texte normalisé enregistré depuis deux champs horaires. */
export const hoursText = (openTime, closeTime) =>
  openTime && closeTime ? `${openTime} - ${closeTime}` : "";

const asTimeValue = (minutes) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** Valeurs à préremplir dans deux champs de type heure. */
export function hoursInputs(value) {
  const parsed = parseHours(value);
  if (!parsed) return { open: "", close: "" };
  return { open: asTimeValue(parsed.open), close: asTimeValue(parsed.close) };
}

/**
 * Statut d'ouverture réel d'un point de vente. Sans horaires exploitables, la
 * disponibilité déclarée par le professionnel reste utilisée.
 */
export function openState(vendor, date = new Date()) {
  // Un professionnel qui a suspendu ses commandes apparaît fermé, même dans
  // ses horaires d'ouverture.
  if (vendor?.is_open === false) {
    return { open: false, known: true, label: "Fermé" };
  }

  const parsed = parseHours(vendor?.hours);

  if (!parsed) {
    return { open: vendor?.is_open !== false, known: false, label: "" };
  }

  const now = beninDate(date);
  const day = DAY_NAMES[now.getDay()];
  if (closedDaysOf(vendor?.closed_days).includes(day)) {
    return { open: false, known: true, label: "Fermé aujourd'hui" };
  }

  const minutes = now.getHours() * 60 + now.getMinutes();
  const open =
    parsed.close > parsed.open
      ? minutes >= parsed.open && minutes < parsed.close
      : minutes >= parsed.open || minutes < parsed.close;

  return {
    open,
    known: true,
    label: open
      ? `Ouvert - jusqu'à ${clock(parsed.close)}`
      : `Fermé - ouvre à ${clock(parsed.open)}`,
  };
}