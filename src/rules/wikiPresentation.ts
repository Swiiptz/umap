import { ATTRIBUTES, ABILITY_GROUPS } from "./m20";

/** Familles de repères du wiki. Les titres non répertoriés restent des explications. */
const sectionTitles = {
  roll: [
    "Jet ordinaire", "Jet de magie", "Quel jet faire avec une fiche déjà prête ?", "Utiliser le score", "Score et réserve de dés", "Volonté permanente et magie",
    "Résister à Psyché", "Condition du déchiffrement", "Initiative", "Attaque et défense",
    "Technique de base", "Résoudre la décharge", "Absorber et dépasser la piste",
    "Absorption et blessures", "Constituer le groupement de d10",
    "Difficulté et nombre de réussites : deux notions distinctes", "Compter les réussites et les 1",
    "Lancer l’Arété, sans ajouter les points de Sphère", "Actions simples, opposées, étendues et multiples",
  ],
  example: ["Exemple de jeu · sentir une présence vivante", "Exemple de jeu — combinaison proposée", "Exemple de lecture des dés"],
  limit: [
    "Avec zéro point", "Possibilités, combinaisons et limites", "Exceptions aux malus", "Zone choisie",
    "Échapper au désastre", "Contrecoup et dissipation", "Points permanents", "Limite de jets",
    "Échecs et interruptions", "Paradoxe pendant le rituel", "Reporter un contrecoup",
    "Paradoxe : la conséquence de la magie", "Modificateurs et exceptions",
  ],
  resource: [
    "Volonté, Quintessence et Paradoxe", "Préparer les fiches", "Achats", "Coûts de campagne", "Progresser", "Évolution en campagne", "Dépenser",
    "Récupérer", "Dépense et limite d’Avatar", "Recharger", "Roue commune", "Accumuler",
    "Temps de guérison", "Soins médicaux et magie", "Piste de santé", "Nature des blessures",
    "Dissipation naturelle et Prime", "Réussites : effet, dégâts, durée et cibles", "Table de base des dégâts ou de la durée",
  ],
  option: ["Répartition des réussites : une option du livre", "Protéger quelqu’un d’autre"],
  mechanic: ["Spécialité", "Spécialité de Sphère", "Scores et spécialités", "Fonctionnement en jeu", "Zéro point, spécialités et Volonté"],
} as const;

export const emphasisLabels = {
  roll: "Jet et résolution",
  example: "Exemple de jeu",
  limit: "Limite ou exception",
  resource: "Valeurs et dépenses",
  option: "Règle optionnelle",
  mechanic: "Règle à retenir",
} as const;

type Emphasis = keyof typeof emphasisLabels;
const emphasisByTitle = new Map<string, Emphasis>();
for (const [kind, titles] of Object.entries(sectionTitles)) {
  for (const title of titles) emphasisByTitle.set(title, kind as Emphasis);
}

export function sectionEmphasis(title: string) {
  return emphasisByTitle.get(title.replace(/^\d+\.\s+/, ""));
}

const traits = [
  ...Object.values(ATTRIBUTES).flat(),
  ...ABILITY_GROUPS.flatMap(group => [...group.primary, ...group.secondary]),
  "attribut social", "attribut mental", "attribut", "capacité",
  "Volonté permanente", "Arété", "Bibliothèque", "Contacts", "Rêve", "Armes secrètes",
].sort((a, b) => b.length - a.length)
  .map(name => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/['’]/g, "['’]"))
  .join("|");

// Quelques constructions précises pour éviter de surligner tous les nombres du texte.
const rollAndValue = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:(?:${traits})\\s+\\+\\s+(?:${traits})|(?:jet d[’']Arété|jet de (?:Volonté|Vigueur|Destinée))|difficulté(?: de base)?(?: est de| à| de)? \\d+(?: à \\d+)?|\\d+\\s*d10|(?:score )?actuel × \\d+|[+−±]\\d+|\\d+ (?:points?|niveaux?|dés|réussites?|XP|heures?|jours?|semaines?|mois)(?: de (?:Volonté(?: temporaire)?|Quintessence|Paradoxe(?: permanent)?))?)(?![\\p{L}\\p{N}])`,
  "giu",
);

export function ruleTextParts(text: string) {
  const parts: { text: string; important: boolean }[] = [];
  let end = 0;
  for (const match of text.matchAll(rollAndValue)) {
    const start = match.index ?? 0;
    if (start > end) parts.push({ text: text.slice(end, start), important: false });
    parts.push({ text: match[0], important: true });
    end = start + match[0].length;
  }
  if (end < text.length) parts.push({ text: text.slice(end), important: false });
  return parts;
}
