/** Séparateur point-virgule : Excel en français ouvre le fichier en colonnes. */
const SEPARATOR = ";";

const escapeCell = (value) => {
  const text = value === null || value === undefined ? "" : String(value);
  if (/[";\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
};

/** Construit un CSV à partir d'une liste d'objets de même forme. */
export function toCsv(rows) {
  if (!Array.isArray(rows) || !rows.length) return "";
  const headers = Object.keys(rows[0]);
  const lines = rows.map((row) =>
    headers.map((header) => escapeCell(row[header])).join(SEPARATOR),
  );
  return [headers.join(SEPARATOR), ...lines].join("\r\n");
}