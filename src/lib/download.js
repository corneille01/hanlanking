/**
 * Télécharge un contenu CSV. Le BOM permet à Excel de lire correctement les
 * accents ; le fichier s'ouvre aussi dans LibreOffice et Numbers.
 */
export function downloadCsv(filename, csv) {
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}