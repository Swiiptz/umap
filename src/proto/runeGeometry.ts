import { RUNES, type RuneName } from "../ui/runes";

export type Polyline = [number, number][];

const cache = new Map<RuneName, Polyline[]>();

/**
 * Échantillonne le tracé SVG d'une rune en polylignes (coordonnées 24×24, y vers le bas).
 * Les sous-tracés sont séparés là où le trait « saute ».
 */
export function runePolylines(name: RuneName, step = 0.35): Polyline[] {
  const hit = cache.get(name);
  if (hit) return hit;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", RUNES[name]);
  svg.appendChild(path);
  svg.style.cssText = "position:absolute;width:0;height:0;visibility:hidden";
  document.body.appendChild(svg);

  const total = path.getTotalLength();
  const lines: Polyline[] = [];
  let current: Polyline = [];
  let prev: DOMPoint | null = null;
  for (let l = 0; l <= total + 0.001; l += step) {
    const p = path.getPointAtLength(Math.min(l, total));
    if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) > step * 2.5) {
      if (current.length > 1) lines.push(current);
      current = [];
    }
    current.push([p.x, p.y]);
    prev = p;
  }
  if (current.length > 1) lines.push(current);
  svg.remove();
  cache.set(name, lines);
  return lines;
}

/** Points « étoiles » d'une rune : extrémités et angles marqués de chaque polyligne. */
export function runeStars(name: RuneName): [number, number][] {
  const stars: [number, number][] = [];
  const push = (p: [number, number]) => {
    if (!stars.some((s) => Math.hypot(s[0] - p[0], s[1] - p[1]) < 2.2)) stars.push(p);
  };
  for (const line of runePolylines(name)) {
    push(line[0]);
    for (let i = 2; i < line.length - 2; i++) {
      const a = line[i - 2], b = line[i], c = line[i + 2];
      const v1 = [b[0] - a[0], b[1] - a[1]], v2 = [c[0] - b[0], c[1] - b[1]];
      const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2) || 1);
      if (cos < 0.6) push(b);
    }
    push(line[line.length - 1]);
  }
  return stars;
}
