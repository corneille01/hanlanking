/* Lots de points : chaque acquisition porte sa date d'expiration. */

const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

export const addMonths = (date, months) => {
  const base = new Date(date || Date.now());
  if (Number.isNaN(base.getTime())) return new Date().toISOString();
  const next = new Date(base);
  next.setMonth(next.getMonth() + (Number(months) || 0));
  return next.toISOString();
};

/** Échéance d'un lot : la validité court à partir de l'attribution. */
export const addDays = (date, days) => {
  const base = new Date(date || Date.now());
  if (Number.isNaN(base.getTime())) return new Date().toISOString();
  return new Date(base.getTime() + (Number(days) || 0) * 24 * 60 * 60 * 1000).toISOString();
};

/** Les points sont des entiers : aucun lot fractionnaire n'est créé. */
const round = (value) => Math.round(Number(value) || 0);

/**
 * Construit les lots à partir du grand livre : une acquisition = un lot.
 * Les débits rattachés à un lot le diminuent ; les débits historiques sans
 * rattachement consomment les lots dont l'expiration est la plus proche.
 */
export function buildLots(
  entries,
  { validityDays = 45, validityMonths = 2, expiryEnabled = true } = {},
) {
  const list = Array.isArray(entries) ? entries : [];
  const now = Date.now();

  const lots = list
    .filter((entry) => Number(entry.points) > 0)
    .map((entry) => ({
      id: entry.id,
      created_date: entry.created_date,
      // La date d'expiration propre au lot prime ; sinon 45 jours après le gain.
      expires_at:
        entry.expires_at || addDays(entry.created_date, validityDays || validityMonths * 30),
      points: round(entry.points),
      used: 0,
      reason: entry.reason || "",
      order_id: entry.order_id || "",
    }))
    .sort((a, b) => new Date(a.expires_at) - new Date(b.expires_at));

  const debits = list.filter((entry) => Number(entry.points) < 0);
  for (const debit of debits) {
    let left = Math.abs(round(debit.points));
    if (debit.lot_id) {
      const lot = lots.find((item) => item.id === debit.lot_id);
      if (lot) {
        lot.used = round(lot.used + left);
        continue;
      }
    }
    for (const lot of lots) {
      if (left <= 0) break;
      const free = round(lot.points - lot.used);
      if (free <= 0) continue;
      const take = Math.min(free, left);
      lot.used = round(lot.used + take);
      left = round(left - take);
    }
  }

  return lots.map((lot) => ({
    ...lot,
    remaining: round(Math.max(0, lot.points - lot.used)),
    expired: expiryEnabled ? new Date(lot.expires_at).getTime() <= now : false,
    days_left: Math.ceil((new Date(lot.expires_at).getTime() - now) / (24 * 60 * 60 * 1000)),
  }));
}

export const availablePoints = (lots) =>
  round(
    (Array.isArray(lots) ? lots : [])
      .filter((lot) => !lot.expired)
      .reduce((total, lot) => total + lot.remaining, 0),
  );

/**
 * Répartit un débit sur les lots dont l'expiration est la plus proche.
 * Retourne la liste des prélèvements, jamais supérieure au disponible.
 */
export function allocateLots(lots, cost) {
  let left = round(cost);
  const parts = [];
  for (const lot of Array.isArray(lots) ? lots : []) {
    if (left <= 0) break;
    if (lot.expired || lot.remaining <= 0) continue;
    const take = round(Math.min(lot.remaining, left));
    if (take <= 0) continue;
    parts.push({ lot_id: lot.id, points: take, expires_at: lot.expires_at });
    left = round(left - take);
  }
  return left > 0 ? [] : parts;
}

/** Lots qui expirent dans les prochains jours, hors lots déjà épuisés. */
export const lotsExpiringWithin = (lots, days) =>
  (Array.isArray(lots) ? lots : []).filter(
    (lot) => !lot.expired && lot.remaining > 0 && lot.days_left <= days,
  );

export const MONTHS_MS = MONTH_MS;