export const formatXof = (value) =>
  `${new Intl.NumberFormat("fr-FR").format(Math.round(Number(value) || 0))} FCFA`;

export const formatHeure = (iso) => {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Porto-Novo",
  });
};

export const formatDate = (iso) => {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Porto-Novo",
  });
};

export const describeOption = (option) => {
  const quantity = option.qty || 0;
  const extra = Math.max(0, quantity - (option.included_qty || 0));
  const parts = [`${option.name} ×${quantity}`];
  if (option.included_qty) parts.push(`${option.included_qty} inclus`);
  if (extra) parts.push(`+${extra} × ${formatXof(option.price_xof)}`);
  return parts.join(" · ");
};

export const normalize = (value) =>
  (value || "")
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();