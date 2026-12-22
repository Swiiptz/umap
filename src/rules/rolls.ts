import { ABILITY_GROUPS, rating, type Character } from "./m20";

/** Un jet préparé : des traits de la fiche, ou un nombre de dés libre si aucun trait n'est choisi. */
export interface RollSetup {
  attribute: string;
  ability: string;
  pool: number;
  diff: number;
  specialty: boolean;
}
export interface FavoriteRoll {
  pool: number;
  diff: number;
  specialty: boolean;
  attribute?: string;
  ability?: string;
}

/** Réserves lancées seules : elles prennent la place de l'attribut. */
export const ARETE = "Arété", WILLPOWER = "Volonté";

/** Nombre de dés des traits choisis, ou `null` si le jet est libre. */
export function poolOf(c: Character, attribute: string, ability: string): number | null {
  if (attribute === ARETE) return Math.min(c.arete ?? 1, c.willpower ?? 5);
  if (attribute === WILLPOWER) return c.willpower ?? 5;
  if (!attribute && !ability) return null;
  const group = ABILITY_GROUPS.find((g) => [...g.primary, ...g.secondary].includes(ability));
  return (attribute ? rating(c.attributes, attribute, 1) : 0) + (group ? rating(c[group.id], ability) : 0);
}

export const rollLabel = (r: { attribute?: string; ability?: string }) => [r.attribute, r.ability].filter(Boolean).join(" + ");

/** Un favori lié à des traits suit la fiche : ses dés montent avec les points achetés. */
export function openFavorite(c: Character, f: FavoriteRoll): RollSetup {
  const attribute = f.attribute ?? "", ability = f.ability ?? "";
  return { attribute, ability, pool: poolOf(c, attribute, ability) ?? f.pool, diff: f.diff, specialty: f.specialty };
}

export function sameFavorite(f: FavoriteRoll, r: RollSetup) {
  if (f.diff !== r.diff || f.specialty !== r.specialty) return false;
  if ((f.attribute ?? "") !== r.attribute || (f.ability ?? "") !== r.ability) return false;
  return !!rollLabel(r) || f.pool === r.pool;
}

/** Firestore refuse `undefined` : les traits absents ne sont pas écrits. */
export const toFavorite = (r: RollSetup): FavoriteRoll => ({
  pool: r.pool, diff: r.diff, specialty: r.specialty,
  ...(r.attribute && { attribute: r.attribute }), ...(r.ability && { ability: r.ability }),
});
