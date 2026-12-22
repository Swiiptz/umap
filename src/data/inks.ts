import { HIGHLIGHT_COLORS, PIN_COLORS, pionColor } from "./places";

/** Encre et nom de chaque joueur, tenus par le MJ et lus par toute la table : chacun voit les mêmes couleurs. */
export interface Ink {
  name: string;
  color: string;
}
export interface Inks {
  list?: Record<string, Ink>;
}
export const INKS = "shared/inks";

/** Le dernier ton des repères est presque l'ivoire du MJ : il ne distingue personne. */
export const INK_COLORS = [...PIN_COLORS.slice(0, -1), ...HIGHLIGHT_COLORS];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const gap = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));

/** La couleur libre la plus éloignée de celles déjà prises ; rien quand la palette est épuisée. */
function farthest(used: Set<string>): string | undefined {
  const apart = (c: string) => Math.min(...[...used].map((u) => gap(c, u)));
  return INK_COLORS.filter((c) => !used.has(c)).sort((a, b) => apart(b) - apart(a))[0];
}

/**
 * Une couleur par joueur : celle de son pion si elle est libre, sinon celle qu'il avait déjà, sinon la libre la plus
 * éloignée des autres. Au-delà de la palette, une couleur sert deux fois.
 * Un joueur parti garde la sienne, son texte restant dans la Chronique.
 */
export function assignInks(players: { id: string; name: string; pion?: string }[], before: Record<string, Ink> = {}): Record<string, Ink> {
  const out: Record<string, Ink> = {};
  const used = new Set<string>();
  const give = (id: string, name: string, color: string) => {
    out[id] = { name, color };
    used.add(color);
  };
  const here = new Set(players.map((p) => p.id));
  for (const [id, ink] of Object.entries(before)) if (!here.has(id)) give(id, ink.name, ink.color);

  const order = [...players].sort((a, b) => (a.id < b.id ? -1 : 1));
  const wish = (pick: (p: (typeof players)[number]) => string | undefined) => {
    for (const p of order) {
      const color = pick(p);
      if (!out[p.id] && color && INK_COLORS.includes(color) && !used.has(color)) give(p.id, p.name, color);
    }
  };
  wish((p) => (before[p.id]?.color === p.pion ? p.pion : undefined));
  wish((p) => p.pion);
  wish((p) => before[p.id]?.color);
  for (const p of order) if (!out[p.id]) give(p.id, p.name, farthest(used) ?? pionColor(p.id));
  return out;
}

export const sameInks = (a: Record<string, Ink>, b: Record<string, Ink>) => {
  const ids = Object.keys(a);
  return ids.length === Object.keys(b).length && ids.every((id) => a[id].name === b[id]?.name && a[id].color === b[id]?.color);
};
