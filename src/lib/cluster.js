/** Regroupe les repères qui tombent dans la même case d'écran (en pixels) au zoom courant. */
export function clusterByPixel(items, project, size = 56) {
  const cells = new Map();
  for (const item of items) {
    const { x, y } = project(item.point);
    const key = `${Math.floor(x / size)}:${Math.floor(y / size)}`;
    cells.set(key, [...(cells.get(key) || []), item]);
  }
  return [...cells.values()];
}
