type Box = { x: number; y: number; width: number; height: number };
type Marker = Box & { radius: number; selected: boolean; pawn: boolean };

// Coordonnées au centre, en pixels d'écran. Réserver toutes les marques avant les noms.
export function placeNames(items: Marker[]) {
  const taken: Box[] = items.map(({ x, y, radius }) => ({
    x, y, width: radius * 2, height: radius * 2.6,
  }));
  const result = items.map(() => ({ dx: 0, dy: 0, quiet: true }));
  const order = items.map((item, i) => ({ ...item, i }))
    .sort((a, b) => Number(b.selected) - Number(a.selected) || Number(b.pawn) - Number(a.pawn));
  for (const { x, y, width, height, radius, pawn, i } of order) {
    const v = (radius * 1.3 + height / 2 + 4) * (pawn ? 1 : -1);
    const h = radius + width / 2 + 5;
    const options = [[0, v], [0, -v], [h, 0], [-h, 0]];
    const free = options.find(([dx, dy]) => !taken.some(box =>
      Math.abs(x + dx - box.x) < (width + box.width) / 2 + 3 &&
      Math.abs(y + dy - box.y) < (height + box.height) / 2 + 3));
    const [dx, dy] = free ?? options[0];
    if (free) taken.push({ x: x + dx, y: y + dy, width, height });
    result[i] = { dx, dy, quiet: !free };
  }
  return result;
}
