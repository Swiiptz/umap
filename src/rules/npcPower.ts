import { ABILITY_GROUPS, MAX, isDoubleBackground, xpCost, type Character, type TraitKind } from "./m20";

/** Repères de préparation de la table, ajustables par le MJ pour chaque PNJ. */
export const NPC_TIERS = [
  { id: "figurant", label: "Figurant", xp: 40 },
  { id: "initie", label: "Initié", xp: 100 },
  { id: "veteran", label: "Vétéran", xp: 250 },
  { id: "elite", label: "Élite", xp: 450 },
  { id: "legende", label: "Légende", xp: 750 },
] as const;
export interface NpcPower {
  tier: (typeof NPC_TIERS)[number]["id"];
  limit: number;
}

export function powerLabel(power?: NpcPower | null) {
  return NPC_TIERS.find(t => t.id === power?.tier)?.label ?? "Libre";
}

/** Coût cumulé depuis une fiche de PNJ vierge. Le premier point d'historique coûte 3 XP. */
export function npcRankCost(kind: TraitKind, name: string, value: number, affinity?: string) {
  const start = kind === "willpower" ? 5 : kind === "attribute" || kind === "arete" ? 1 : 0;
  const options = { affinity: name === affinity, double: kind === "background" && isDoubleBackground(name) };
  let cost = 0;
  for (let rank = start; rank < Math.min(value, MAX[kind]); rank++) {
    cost += xpCost(kind, kind === "background" ? Math.max(1, rank) : rank, options);
  }
  return cost;
}

/** On recalcule depuis les rangs réels. Changer de classe, d'affinité ou baisser un
 * trait ne crée donc ni crédit en double, ni écriture dans le journal d'XP des PJ. */
export function npcBudget(c: Character) {
  const sum = (kind: TraitKind, list?: Record<string, number>) =>
    Object.entries(list ?? {}).reduce((s, [name, value]) => s + npcRankCost(kind, name, value, c.identity?.affinitySphere), 0);
  const lines = [
    { label: "Attributs", value: sum("attribute", c.attributes) },
    { label: "Capacités", value: ABILITY_GROUPS.reduce((s, group) => s + sum("ability", c[group.id]), 0) },
    { label: "Historiques", value: (c.backgrounds ?? []).reduce((s, item) => s + npcRankCost("background", item.name, item.rating), 0) },
    { label: "Sphères", value: sum("sphere", c.spheres) },
    { label: "Arété", value: npcRankCost("arete", "Arété", c.arete ?? 1) },
    { label: "Volonté", value: npcRankCost("willpower", "Volonté", c.willpower ?? 5) },
  ];
  const spent = lines.reduce((s, line) => s + line.value, 0);
  const limit = c.npcPower?.limit ?? null;
  return { lines, spent, limit, remaining: limit === null ? null : limit - spent };
}

export function npcRankBlock(c: Character, kind: TraitKind, name: string, from: number, to: number) {
  if (kind === "arete" && to < from && to < Math.max(0, ...Object.values(c.spheres ?? {}))) {
    return "Baisse d’abord les Sphères qui dépasseraient l’Arété.";
  }
  if (!c.npcPower || to <= from) return null;
  const affinity = c.identity?.affinitySphere;
  const cost = npcRankCost(kind, name, to, affinity) - npcRankCost(kind, name, from, affinity);
  const missing = npcBudget(c).spent + cost - c.npcPower.limit;
  return cost > 0 && missing > 0 ? `${name} au rang ${to} coûte ${cost} XP. Il manque ${missing} XP.` : null;
}
