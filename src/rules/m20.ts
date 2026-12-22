import type { FavoriteRoll } from "./rolls";
import type { InventoryItem } from "./inventory";
import type { MeritOrFlaw } from "./merits";
import type { NpcPower } from "./npcPower";
/**
 * Règles de la fiche Mage 20e anniversaire (VF), résumées dans docs/regles-fiche-m20.md.
 * Ce module ne contient que des faits de jeu (listes, chiffres, barèmes) et des fonctions pures :
 * la fiche, l'assistant de création et la jauge d'XP s'appuient tous dessus.
 */

export const ATTRIBUTES = {
  Physique: ["Force", "Dextérité", "Vigueur"],
  Social: ["Charisme", "Manipulation", "Apparence"],
  Mental: ["Perception", "Intelligence", "Astuce"],
} as const;
export type AttributeGroup = keyof typeof ATTRIBUTES;
export const ATTRIBUTE_GROUPS = Object.keys(ATTRIBUTES) as AttributeGroup[];

export const TALENTS = ["Art", "Athlétisme", "Bagarre", "Commandement", "Empathie", "Expérience de la rue", "Expression", "Intimidation", "Intuition", "Subterfuge", "Vigilance"];
export const SKILLS = ["Armes à feu", "Artisanats", "Arts martiaux", "Conduite", "Étiquette", "Furtivité", "Méditation", "Mêlée", "Recherche", "Survie", "Technologie"];
export const KNOWLEDGES = ["Cosmologie", "Droit", "Énigmes", "Érudition", "Ésotérisme", "Informatique", "Investigation", "Médecine", "Occultisme", "Politique", "Sciences"];

export const SECONDARY_TALENTS = ["Animaux", "Aplomb", "Do", "Fouilles", "Haut rituel", "Picoler", "Rêve éveillé", "Séduction", "Vol"];
export const SECONDARY_SKILLS = ["Acrobaties", "Armes à énergie", "Biotechnologie", "Équitation", "Hypertechnologie", "Réacteur dorsal", "Tir à l'arc", "Torture"];
export const SECONDARY_KNOWLEDGES = ["Connaissance locale", "Cryptographie", "Cultures étrangères", "Démolition", "Finance", "Folklore/Données DR", "Médias", "Pharmacopée/Poisons", "Systèmes de pensée"];

/** Les trois familles de capacités, avec leur champ dans le document Firestore. */
export const ABILITY_GROUPS = [
  { id: "talents", label: "Talents", primary: TALENTS, secondary: SECONDARY_TALENTS },
  { id: "skills", label: "Compétences", primary: SKILLS, secondary: SECONDARY_SKILLS },
  { id: "knowledges", label: "Connaissances", primary: KNOWLEDGES, secondary: SECONDARY_KNOWLEDGES },
] as const;
export type AbilityField = (typeof ABILITY_GROUPS)[number]["id"];

export const SPHERES = ["Correspondance", "Entropie", "Esprit", "Forces", "Matière", "Prime", "Psyché", "Temps", "Vie"] as const;
export type Sphere = (typeof SPHERES)[number];

export const ESSENCES = ["Dynamique", "Motivale", "Primordiale", "Questive"];
export const ARCHETYPES = [
  "Activiste", "Bienfaiteur", "Bouffon", "Gamin", "Hacker", "Hédoniste", "Idéaliste", "Individualiste", "Innovateur", "Machine", "Martyr",
  "Monstre", "Pernicieux", "Prophète", "Redresseur de torts", "Savant fou", "Solitaire", "Survivant", "Traditionaliste", "Visionnaire",
];

/** Historiques ; `double` = coûte deux fois plus (marqués `$` dans le livre). */
export const BACKGROUNDS: { name: string; double?: boolean; only?: "Union Technocratique" | "chamanes" }[] = [
  { name: "Accréditations" }, { name: "Alliés" }, { name: "Améliorations", double: true }, { name: "Arcane/Artifice" },
  { name: "Armes secrètes", only: "Union Technocratique" }, { name: "Avatar/Génie" }, { name: "Bénédiction" }, { name: "Bibliothèque" },
  { name: "Contacts" }, { name: "Culte" }, { name: "Destinée" }, { name: "Espions" }, { name: "Familier/Compagnon" },
  { name: "Fausse identité" }, { name: "Fondation/Canevas" }, { name: "Forteresse mentale" }, { name: "Influence" },
  { name: "Légende" }, { name: "Mentor" }, { name: "Node" }, { name: "Parrain" }, { name: "Prodige" }, { name: "Rang" },
  { name: "Renforts" }, { name: "Renommée" }, { name: "Réquisitions", only: "Union Technocratique" }, { name: "Ressources" },
  { name: "Rêve/Hyperassimilation" }, { name: "Sanctum/Laboratoire", double: true }, { name: "Servants" }, { name: "Statut" },
  { name: "Totem", double: true, only: "chamanes" }, { name: "Vies antérieures" },
];
/** L'ancienne fiche écrivait « Avatar » tout court : les deux noms désignent le même historique. */
export const isAvatar = (name: string) => name === "Avatar" || name.startsWith("Avatar/");
/** Anciens noms enregistrés dans des fiches existantes → nom du livre. */
export const BACKGROUND_ALIASES: Record<string, string> = {
  Avatar: "Avatar/Génie",
  Amélioration: "Améliorations",
  "Arcane/Voile": "Arcane/Artifice",
  Merveille: "Prodige",
};
export const backgroundName = (name: string) => BACKGROUND_ALIASES[name] ?? name;
export const isDoubleBackground = (name: string) => BACKGROUNDS.some((b) => b.name === backgroundName(name) && b.double);

export const AFFILIATIONS = ["Traditions", "Union Technocratique", "Disparates"] as const;
export type Affiliation = (typeof AFFILIATIONS)[number];

const ALL: Sphere[] = [...SPHERES];
/** Sphères d'affinité par secte (p. 251-252). Les Sphères propres à la Technocratie sont ramenées à leur équivalent. */
export const SECTS: Record<Affiliation, Record<string, Sphere[]>> = {
  Traditions: {
    "Adeptes du Virtuel": ["Correspondance", "Forces"],
    "Fraternité Akashite": ["Psyché", "Vie"],
    "Chœur Céleste": ["Prime", "Forces", "Esprit"],
    "Culte de l'Extase": ["Temps", "Vie", "Psyché"],
    Euthanatos: ["Entropie", "Vie", "Esprit"],
    "Ordre d'Hermès": ["Forces"],
    Parlesonges: ["Esprit", "Forces", "Vie", "Matière"],
    "Fils de l'Éther": ["Matière", "Forces", "Prime"],
    Verbenae: ["Vie", "Forces"],
  },
  "Union Technocratique": {
    "Ingénieurs du Vide": ["Esprit", "Correspondance", "Forces"],
    "Itération X": ["Forces", "Matière", "Temps"],
    "Nouvel Ordre Mondial": ["Psyché", "Correspondance"],
    Progéniteurs: ["Vie", "Prime"],
    Syndicat: ["Entropie", "Psyché", "Prime"],
  },
  Disparates: {
    "Ahl-i-Batin": ["Correspondance", "Psyché"],
    "Bata'a": ["Vie", "Esprit"],
    "Enfants du Savoir": ["Forces", "Matière", "Prime", "Entropie"],
    Excavés: ALL,
    "Kopa Loei": ALL,
    Ngoma: ["Vie", "Psyché", "Prime", "Esprit"],
    Orphelins: ALL,
    "Sœurs d'Hippolyte": ["Vie", "Psyché"],
    Taftâni: ["Forces", "Matière", "Prime", "Esprit"],
    Templiers: ["Forces", "Vie", "Psyché", "Prime"],
    "Wu Lung": ["Esprit", "Forces", "Matière", "Vie"],
  },
};

export function affinitiesOf(affiliation?: string, sect?: string): Sphere[] {
  // Règle de la table : une affiliation seule ne restreint pas l’affinité.
  if (!sect?.trim()) return [...SPHERES];
  const table = SECTS[affiliation as Affiliation];
  return table && Object.hasOwn(table, sect) ? table[sect] : [];
}

/** Niveaux de santé et malus de dés (p. 406). */
export const HEALTH_LEVELS = [
  { label: "Contusion", penalty: 0 },
  { label: "Blessure légère", penalty: -1 },
  { label: "Blessure moyenne", penalty: -1 },
  { label: "Blessure grave", penalty: -2 },
  { label: "Handicap", penalty: -2 },
  { label: "Infirmité", penalty: -5 },
  { label: "Invalidité", penalty: null },
] as const;
/** Une case de santé : vide, ou un type de dégâts. */
export type Damage = "" | "contondant" | "letal" | "aggrave";
export const DAMAGE_MARK: Record<Exclude<Damage, "">, string> = { contondant: "/", letal: "X", aggrave: "*" };

/** Malus de dés courant : celui de la case la plus basse cochée ; null = hors de combat. */
export function woundPenalty(health: Damage[]): number | null {
  let worst = -1;
  health.forEach((d, i) => d && (worst = i));
  if (worst < 0) return 0;
  return HEALTH_LEVELS[worst].penalty;
}

/** Les cases suivent toujours l'ordre aggravé > létal > contondant, du haut vers le bas. */
export function addDamage(health: Damage[], type: Exclude<Damage, "">): Damage[] {
  const rank = { aggrave: 3, letal: 2, contondant: 1, "": 0 } as const;
  const marks = health.filter(Boolean) as Exclude<Damage, "">[];
  if (marks.length >= HEALTH_LEVELS.length) return health;
  marks.push(type);
  marks.sort((a, b) => rank[b] - rank[a]);
  return HEALTH_LEVELS.map((_, i) => marks[i] ?? "");
}
export function healDamage(health: Damage[]): Damage[] {
  const marks = health.filter(Boolean);
  marks.pop();
  return HEALTH_LEVELS.map((_, i) => (marks[i] as Damage) ?? "");
}

export const WHEEL_SIZE = 20;
export const MAX_QUINTESSENCE_PER_ROLL = 3;

// ---------------------------------------------------------------- fiche

export interface Identity {
  name?: string;
  player?: string;
  chronicle?: string;
  concept?: string;
  affiliation?: string;
  /** La secte (le champ garde le nom de l'ancienne fiche). */
  faction?: string;
  nature?: string;
  demeanor?: string;
  essence?: string;
  affinitySphere?: string;
  motivation?: string;
}

export interface XpEntry {
  delta: number;
  note: string;
  at: number;
  /** gain : catégorie (« Automatique », « Réussite »…) ; dépense : trait acheté. */
  category?: string;
  trait?: string;
}

export interface Focus {
  paradigm?: string;
  practice?: string;
  instruments?: string[];
}

export interface Character {
  portrait?: string;
  grimoire?: string;
  activeEffects?: string;
  nextGoal?: string;
  favoriteRolls?: FavoriteRoll[];
  /** Classement privé des fiches de la collection npcs. */
  npcGroup?: string;
  /** Sans classe, les PNJ conservent leurs ajustements libres. */
  npcPower?: NpcPower | null;
  journalId?: string;
  archived?: boolean;
  ownerEmail?: string;
  identity?: Identity;
  attributes?: Record<string, number>;
  talents?: Record<string, number>;
  skills?: Record<string, number>;
  knowledges?: Record<string, number>;
  spheres?: Record<string, number>;
  arete?: number;
  willpower?: number;
  willpowerSpent?: number;
  quintessence?: number;
  paradox?: number;
  /** Paradoxe permanent : cases gravées sur la roue (p. 332). */
  paradoxPermanent?: number;
  backgrounds?: { name: string; rating: number }[];
  merits?: MeritOrFlaw[];
  flaws?: MeritOrFlaw[];
  /** Par défaut, le propriétaire peut modifier ces deux listes pendant la création. */
  meritAccess?: "creation" | "always" | "gm";
  /** Ancienne fiche : booléens ; nouvelle : types de dégâts. */
  health?: (Damage | boolean)[];
  focus?: Focus;
  /** Ancienne fiche : focus en texte libre. */
  foci?: string;
  notes?: string;
  inventory?: InventoryItem[];
  xp?: number;
  xpLog?: XpEntry[];
  creationMode?: boolean;
}

/** Nom à montrer : celui du personnage, sinon le début de l'adresse du joueur, jamais son identifiant. */
export const characterName = (c?: Pick<Character, "ownerEmail"> & { identity?: { name?: string } }) =>
  c?.identity?.name?.trim() || c?.ownerEmail?.split("@")[0] || "Sans nom";

/** Lit la santé de l'ancienne fiche (cases cochées) comme des dégâts contondants. */
export function readHealth(h: Character["health"]): Damage[] {
  return HEALTH_LEVELS.map((_, i) => {
    const v = h?.[i];
    return v === true ? "contondant" : typeof v === "string" ? v : "";
  });
}

export const rating = (map: Record<string, number> | undefined, name: string, base = 0) => map?.[name] ?? base;

// ---------------------------------------------------------------- XP

export type TraitKind = "attribute" | "ability" | "sphere" | "arete" | "willpower" | "background";

/** Coût en XP pour passer du niveau `current` au suivant (p. 253, 336). */
export function xpCost(kind: TraitKind, current: number, opts: { affinity?: boolean; double?: boolean } = {}): number {
  switch (kind) {
    case "attribute":
      return current * 4;
    case "ability":
      return current === 0 ? 3 : current * 2;
    case "sphere":
      return current === 0 ? 10 : current * (opts.affinity ? 7 : 8);
    case "arete":
      return current * 8;
    case "willpower":
      return current;
    case "background":
      return current * (opts.double ? 6 : 3);
  }
}

export const REFUND = "Remboursement";
export const XP_SESSION = ["Automatique", "Courbe d'apprentissage", "Focus", "Héroïsme"];
export const XP_STORY = ["Réussite", "Danger", "Sagesse", "Drame"];

/** Gagné, dépensé, disponible, d'après le journal (l'ancien champ `xp` sert si le journal est vide). */
export function xpTotals(c: Character) {
  const log = c.xpLog ?? [];
  // un remboursement (trait baissé par le MJ) réduit la dépense au lieu de compter comme un gain
  const refunds = log.filter((e) => e.category === REFUND).reduce((s, e) => s + e.delta, 0);
  const earned = log.filter((e) => e.delta > 0 && e.category !== REFUND).reduce((s, e) => s + e.delta, 0);
  const spent = log.filter((e) => e.delta < 0).reduce((s, e) => s - e.delta, 0) - refunds;
  const available = c.xp ?? earned - spent;
  return { earned: Math.max(earned, available + spent), spent, available };
}

/** Plafonds absolus des traits (hors création). */
export const MAX = { attribute: 5, ability: 5, sphere: 5, arete: 10, willpower: 10, background: 5 };

/** Raison qui empêche de monter un trait, ou null. */
export function raiseBlock(c: Character, kind: TraitKind, name: string, current: number): string | null {
  if (kind === "sphere" && current + 1 > (c.arete ?? 1)) return `Aucune Sphère ne peut dépasser l'Arété (${c.arete ?? 1}).`;
  const max = MAX[kind];
  if (current >= max) return `Maximum atteint (${max}).`;
  void name;
  return null;
}

// ---------------------------------------------------------------- création (p. 249-257)

export const CREATION = {
  attributes: [7, 5, 3],
  abilities: [13, 9, 5],
  abilityCap: 3,
  backgrounds: 7,
  spheres: 6,
  areteMax: 3,
  willpower: 5,
  bonus: 15,
  flawsMax: 7,
};
export const BONUS_COST = { attribute: 5, ability: 2, background: 1, sphere: 7, arete: 4, willpower: 1, quintessencePer4: 1 };

const sum = (m: Record<string, number> | undefined, names?: readonly string[]) =>
  Object.entries(m ?? {}).reduce((s, [k, v]) => (names && !names.includes(k) ? s : s + (v || 0)), 0);

/** Points dépensés par groupe d'attributs, au-dessus du 1 gratuit. */
export function attributeSpend(c: Character): Record<AttributeGroup, number> {
  return Object.fromEntries(
    ATTRIBUTE_GROUPS.map((g) => [g, ATTRIBUTES[g].reduce((s, a) => s + Math.max(0, rating(c.attributes, a, 1) - 1), 0)]),
  ) as Record<AttributeGroup, number>;
}

export function abilitySpend(c: Character): Record<AbilityField, number> {
  return { talents: sum(c.talents), skills: sum(c.skills), knowledges: sum(c.knowledges) };
}

export function backgroundSpend(c: Character): number {
  return (c.backgrounds ?? []).reduce((s, b) => s + (b.rating || 0) * (isDoubleBackground(b.name) ? 2 : 1), 0);
}

export const sphereSpend = (c: Character) => sum(c.spheres);

export function playerCanEditMerits(c: Character) {
  return c.meritAccess === "always" || (c.meritAccess !== "gm" && !!c.creationMode);
}

/** Un handicap génétique compense une Amélioration et ne donne aucun bonus (p. 652). */
export function meritTotals(c: Character) {
  const points = (list: MeritOrFlaw[] = []) => list.reduce((sum, item) =>
    Number.isSafeInteger(item.points) && item.points > 0 ? sum + item.points : sum, 0);
  const flaws = points(c.flaws?.filter(item => item.category !== "Génétique"));
  return { cost: points(c.merits), flaws, credit: Math.min(CREATION.flawsMax, flaws) };
}

// ---------------------------------------------------------------- budget de création (p. 252-253)

export interface BudgetLine {
  key: string;
  label: string;
  /** Points pris sur le budget gratuit. */
  used: number;
  budget: number;
  /** Points de bonus nécessaires pour ce qui dépasse. */
  bonus: number;
}

export interface CreationBudget {
  lines: BudgetLine[];
  bonusUsed: number;
  bonusBudget: number;
  /** Règles de création non respectées. */
  issues: string[];
}

/**
 * Répartit les points de la fiche sur les budgets gratuits puis sur les points de bonus.
 * Le classement des groupes (7/5/3, 13/9/5) est déduit : le groupe le plus dépensé reçoit le plus gros
 * budget, ce qui minimise toujours le coût en bonus.
 */
export function creationBudget(c: Character): CreationBudget {
  const lines: BudgetLine[] = [];
  const issues: string[] = [];

  const ranked = <K extends string>(spend: Record<K, number>, budgets: number[]) =>
    (Object.entries(spend) as [K, number][]).sort((a, b) => b[1] - a[1]).map(([k, v], i) => ({ k, v, budget: budgets[i] }));

  for (const { k, v, budget } of ranked(attributeSpend(c), CREATION.attributes)) {
    const over = Math.max(0, v - budget);
    lines.push({ key: `attr-${k}`, label: k, used: v - over, budget, bonus: over * BONUS_COST.attribute });
  }

  // Capacités : au-delà de 3, chaque point se paie en bonus ; le reste se classe 13/9/5.
  const base: Record<string, number> = {};
  let aboveCap = 0;
  for (const g of ABILITY_GROUPS) {
    const values = Object.values(c[g.id] ?? {}) as number[];
    base[g.id] = values.reduce((s, v) => s + Math.min(v || 0, CREATION.abilityCap), 0);
    aboveCap += values.reduce((s, v) => s + Math.max(0, (v || 0) - CREATION.abilityCap), 0);
  }
  for (const { k, v, budget } of ranked(base, CREATION.abilities)) {
    const over = Math.max(0, v - budget);
    const label = ABILITY_GROUPS.find((g) => g.id === k)?.label ?? k;
    lines.push({ key: `abil-${k}`, label, used: v - over, budget, bonus: over * BONUS_COST.ability });
  }
  if (aboveCap) lines.push({ key: "abil-cap", label: "Capacités au-delà de 3", used: 0, budget: 0, bonus: aboveCap * BONUS_COST.ability });

  const bg = backgroundSpend(c);
  lines.push({ key: "bg", label: "Historiques", used: Math.min(bg, CREATION.backgrounds), budget: CREATION.backgrounds, bonus: Math.max(0, bg - CREATION.backgrounds) * BONUS_COST.background });

  const sp = sphereSpend(c);
  lines.push({ key: "sph", label: "Sphères", used: Math.min(sp, CREATION.spheres), budget: CREATION.spheres, bonus: Math.max(0, sp - CREATION.spheres) * BONUS_COST.sphere });

  const arete = c.arete ?? 1;
  const wp = c.willpower ?? CREATION.willpower;
  const avatar = (c.backgrounds ?? []).find((b) => backgroundName(b.name) === "Avatar/Génie")?.rating ?? 0;
  const q = c.quintessence ?? avatar;
  lines.push({ key: "arete", label: "Arété au-delà de 1", used: 0, budget: 0, bonus: Math.max(0, arete - 1) * BONUS_COST.arete });
  lines.push({ key: "wp", label: "Volonté au-delà de 5", used: 0, budget: 0, bonus: Math.max(0, wp - CREATION.willpower) * BONUS_COST.willpower });
  lines.push({ key: "q", label: "Quintessence au-delà de l'Avatar", used: 0, budget: 0, bonus: Math.ceil(Math.max(0, q - avatar) / 4) * BONUS_COST.quintessencePer4 });

  const { cost, flaws, credit } = meritTotals(c);
  if (cost) lines.push({ key: "merits", label: "Atouts", used: 0, budget: 0, bonus: cost });
  if (flaws > CREATION.flawsMax) issues.push(`Handicaps : ${flaws} points. Seuls ${CREATION.flawsMax} comptent pour le budget.`);

  if (avatar < 1) issues.push("Avatar : 1 point au moins.");
  if (arete > CREATION.areteMax) issues.push(`Arété : ${CREATION.areteMax} au plus à la création.`);
  const spheres = c.spheres ?? {};
  if (Object.values(spheres).some((v) => v > arete)) issues.push("Aucune Sphère ne dépasse l'Arété.");
  const affinity = c.identity?.affinitySphere;
  if (!affinity) issues.push("Choisir une Sphère d'affinité.");
  else if (!(spheres[affinity] > 0)) issues.push(`${affinity} : 1 point au moins (Sphère d'affinité).`);
  if (!c.focus?.paradigm?.trim()) issues.push("Focus · préciser le paradigme.");
  if (!c.focus?.practice?.trim()) issues.push("Focus · préciser la pratique.");
  const instruments = new Set((c.focus?.instruments ?? []).map(i=>i.trim().toLocaleLowerCase("fr")).filter(Boolean));
  if (instruments.size < 7) issues.push("Focus · choisir au moins 7 instruments distincts.");

  const bonusUsed = lines.reduce((s, l) => s + l.bonus, 0);
  const bonusBudget = CREATION.bonus + credit;
  if (bonusUsed > bonusBudget) issues.push(`Points de bonus : ${bonusUsed} dépensés sur ${bonusBudget}.`);
  return { lines, bonusUsed, bonusBudget, issues };
}

/**
 * Valeur plancher qu'un joueur ne peut pas descendre : le niveau atteint par ses achats en XP,
 * diminué des remboursements du MJ. Lu dans le journal (« Nom 2 → 3 »).
 */
export function xpFloor(c: Character, name: string): number {
  let floor = 0;
  for (const e of c.xpLog ?? []) {
    if (!e.trait || !e.trait.startsWith(name + " ")) continue;
    const m = /^(\d+) → (\d+)$/.exec(e.trait.slice(name.length + 1));
    if (!m) continue;
    const to = Number(m[2]);
    if (e.category === REFUND) floor = Math.min(floor, to);
    else if (e.delta < 0) floor = Math.max(floor, to);
  }
  return floor;
}
