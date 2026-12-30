/** Ouvert maintenant, à l'heure du Bénin : interrupteur du pro, jour et horaires déclarés. */
export function isOpenNow(vendor, now = new Date()) {
  if (!vendor.is_open) return false;
  const local = new Date(now.getTime() + 3600000);
  const day = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"][local.getUTCDay()];
  if (String(vendor.closed_days || "").toLowerCase().includes(day)) return false;
  const minutes = (value) => {
    const found = String(value || "").match(/^(\d{1,2})\s*[:h]\s*(\d{2})?/i);
    return found ? Number(found[1]) * 60 + Number(found[2] || 0) : null;
  };
  const times = String(vendor.hours || "").match(/\d{1,2}\s*[:h]\s*(\d{2})?/gi) || [];
  if (times.length < 2) return true;
  const from = minutes(times[0]);
  const to = minutes(times[times.length - 1]);
  const current = local.getUTCHours() * 60 + local.getUTCMinutes();
  return from <= to ? current >= from && current < to : current >= from || current < to;
}
