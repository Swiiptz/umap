type Point = { x: number; y: number };
type Frame = Point & { s: number };
export type MapStop = Point & { zoom: number; key: string | null };

export function saveStop(view: Frame, w: number, h: number, fit: number, key: string | null): MapStop {
  return { x: (w / 2 - view.x) / view.s, y: (h / 2 - view.y) / view.s, zoom: view.s / fit, key };
}

export function restoreStop(stop: MapStop, w: number, h: number, fit: number): Frame {
  const s = fit * stop.zoom;
  return { s, x: w / 2 - stop.x * s, y: h / 2 - stop.y * s };
}

export function recentMaps(stored: unknown, current: string) {
  const previous = Array.isArray(stored) ? stored.filter((key): key is string => typeof key === "string") : [];
  return [...new Set([current, ...previous])].slice(0, 9);
}

/** Longueur du trajet en pixels de l'image source, indépendante du zoom. */
export function routeLength(points: Point[]) {
  return points.reduce((sum, p, i) => i === 0 ? 0 : sum + Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y), 0);
}

/** Distance lisible à table et durée de marche à 5 km/h. Sans échelle, seulement la longueur en pixels. */
export function describeRoute(pixels: number, metresPerPixel?: number) {
  const number = (n: number, digits = 0) => n.toLocaleString("fr-FR", { maximumFractionDigits: digits });
  if (!metresPerPixel || !Number.isFinite(metresPerPixel) || metresPerPixel < 0) return { distance: number(pixels) + " px", walk: null };
  const metres = pixels * metresPerPixel;
  const minutes = Math.max(1, Math.round(metres / (5000 / 60)));
  const hours = Math.floor(minutes / 60);
  return {
    distance: metres >= 1000 ? number(metres / 1000, 1) + " km" : number(metres) + " m",
    walk: (hours ? hours + " h " + String(minutes % 60).padStart(2, "0") : minutes + " min") + " à pied",
  };
}
