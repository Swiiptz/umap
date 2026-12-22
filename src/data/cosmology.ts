import type { Backend } from "./backend";
import type { RuneName, SphereId } from "../ui/runes";

/**
 * Cosmologie de l'Atlas, d'après le White Wolf Wiki (Near Realms, True Horizon, Deep Umbra,
 * Astral Reaches, Dreaming, Dark Kingdoms). Les identifiants viennent de l'ancien site et ne changent pas :
 * les découvertes, les codes, les cartes et les récits enregistrés en dépendent.
 *
 * Carte 3D : le disque de l'Umbra est horizontal (plan x/z), la Terre au centre.
 * Anneaux, de l'intérieur vers l'extérieur : Umbra proche (les Near Realms), Horizon
 * (Concordia, Autochthonia, la Lune et les planètes intérieures), Umbra lointaine (planètes
 * extérieures, Malfeas). Axe vertical : le Haut-Umbra au-dessus, le monde des morts en dessous.
 * Le Songe flotte à l'écart du disque : c'est un monde à part.
 */
export type Shape =
  | "earth"
  | "orb"
  | "chalice"
  | "rock"
  | "lush"
  | "ruins"
  | "fortress"
  | "crystal"
  | "towers"
  | "bowl"
  | "storm"
  | "maze"
  | "ink"
  | "serpent"
  | "horizon";

export type Strate = "centre" | "proche" | "horizon" | "lointaine" | "haut" | "songe" | "sombre";

export const STRATES: { id: Strate; label: string; radius?: number }[] = [
  { id: "proche", label: "Umbra proche", radius: 7 },
  { id: "horizon", label: "Horizon", radius: 12 },
  { id: "lointaine", label: "Umbra lointaine", radius: 19.5 },
];
const R = Object.fromEntries(STRATES.map((s) => [s.id, s.radius ?? 0])) as Record<Strate, number>;

export interface Realm {
  id: string;
  name: string;
  subtitle: string;
  group: string;
  strate: Strate;
  rune: RuneName;
  sphere?: SphereId;
  /** Couleur principale (roche, verre) et couleur d'accent (lumière, végétation). */
  color: string;
  accent: string;
  shape: Shape;
  /** Position dans l'espace : x/z le disque de l'Umbra, y la hauteur. */
  pos: [number, number, number];
  size: number;
  /**
   * Royaume à révéler d'abord : sans lui, celui-ci reste caché. Le Songe et le Paradoxe ont changé
   * de couche mais gardent leur ancien parent, pour ne rien dévoiler ni cacher dans une campagne en cours.
   */
  parent?: string;
}

/** Couleurs des Sphères en sRGB pour la 3D (mêmes teintes que les tokens CSS). */
export const SPHERE_HEX: Record<SphereId, string> = {
  correspondance: "#6fb8f0",
  entropie: "#e5759b",
  esprit: "#5fd3c6",
  forces: "#f2835a",
  matiere: "#e0ab5e",
  prime: "#f0d266",
  psyche: "#d985d8",
  temps: "#a3a6f2",
  vie: "#78d28a",
};

function sphereLabel(s: SphereId) {
  return { correspondance: "Correspondance", entropie: "Entropie", esprit: "Esprit", forces: "Forces", matiere: "Matière", prime: "Prime", psyche: "Psyché", temps: "Temps", vie: "Vie" }[s];
}

/** Point sur un anneau du disque, angle en degrés (0 = devant, vers la caméra). */
function onRing(radius: number, deg: number, y = 0): [number, number, number] {
  const a = (deg * Math.PI) / 180;
  return [Math.sin(a) * radius, y, Math.cos(a) * radius];
}

// Les neuf royaumes des Sphères : planètes intérieures et Lune dans l'Horizon, les autres au-delà
const SPHERE_REALMS: [string, string, SphereId, "horizon" | "lointaine", number][] = [
  ["mercury", "Mercure", "correspondance", "horizon", 35],
  ["venus", "Vénus", "vie", "horizon", 95],
  ["moon", "Lune", "prime", "horizon", 325],
  ["mars", "Mars", "forces", "horizon", 265],
  ["jupiter", "Jupiter", "matiere", "lointaine", 290],
  ["saturn", "Saturne", "temps", "lointaine", 263],
  ["uranus", "Uranus", "esprit", "lointaine", 122],
  ["neptune", "Neptune", "psyche", "lointaine", 232],
  ["pluto", "Pluton", "entropie", "lointaine", 208],
];
/** Tailles inspirées des astres : géantes gazeuses grosses, petites planètes rocheuses. */
const SPHERE_SIZE: Record<string, number> = {
  jupiter: 1.5, saturn: 1.3, neptune: 1.12, uranus: 1.05, venus: 0.92, mars: 0.82, moon: 0.72, mercury: 0.66, pluto: 0.6,
};
const sphereRealms: Realm[] = SPHERE_REALMS.map(([id, name, sphere, strate, deg], i) => ({
  id,
  name,
  subtitle: id === "moon" ? "Astre de Prime, une Sphère que la Terre lui dispute" : `Royaume de la Sphère ${sphereLabel(sphere)}`,
  group: `${strate === "horizon" ? "Horizon" : "Umbra lointaine"} — Royaume de Sphère`,
  strate,
  rune: sphere,
  sphere,
  color: SPHERE_HEX[sphere],
  accent: SPHERE_HEX[sphere],
  shape: "orb",
  pos: onRing(R[strate], deg, 2.2 + Math.sin(i * 1.3) * 0.6),
  size: SPHERE_SIZE[id] ?? 1,
}));

// Umbra proche : les Near Realms, qui flottent dans l'Umbra moyenne
const MINOR: [string, string, string, Shape, string, string, RuneName][] = [
  ["erebus", "Erebus", "Roc assombri par les ombres", "rock", "#2c2a33", "#8a86a0", "oblivion"],
  ["legendaire", "Royaume Légendaire", "Ruines mythiques envahies de lianes", "ruins", "#5a5446", "#8fe07a", "matiere"],
  ["ete", "Pays d'Été", "Prairie dorée éternelle", "lush", "#7a6a48", "#f0d888", "vie"],
  ["wolfshome", "Wolfshome", "Forêt sauvage et tanière rocheuse", "lush", "#4d4236", "#9ab98a", "vie"],
  ["pangaea", "Pangaea", "Jungle primordiale intacte", "lush", "#3f4a36", "#6fae6f", "vie"],
  ["flux", "Flux Realm", "Terrain instable et failles d'énergie", "crystal", "#3a2a4a", "#b87fe0", "entropie"],
  ["battleground", "Battleground", "Champ de bataille cicatrisé", "ruins", "#5a3a3a", "#d67a6a", "forces"],
  ["abyss", "L'Abysse", "Gouffre béant aux fissures lumineuses", "rock", "#26201e", "#ff5a3a", "oblivion"],
  ["atrocity", "Royaume de l'Atrocité", "Terre tordue par la violence", "crystal", "#3a2424", "#d6304a", "entropie"],
  ["aetherial", "Royaume Éthéré", "Flèches cristallines éthérées", "crystal", "#2c5a7a", "#8fd6ff", "forces"],
  ["scar", "La Cicatrice", "Île fracturée par une plaie d'énergie", "rock", "#3a2c2c", "#ff8a4a", "entropie"],
  ["cyberrealm", "CyberRealm", "Zone technocratique — tours de données", "towers", "#1c2a3a", "#4fd6ff", "correspondance"],
];
const minorRealms: Realm[] = MINOR.map(([id, name, subtitle, shape, color, accent, rune], i) => ({
  id,
  name,
  subtitle,
  group: id === "cyberrealm" ? "Umbra proche — Zone technocratique" : "Umbra proche — Royaume mineur",
  strate: "proche",
  rune,
  color,
  accent,
  shape,
  pos: onRing(R.proche + (i % 2 ? 0.8 : -0.4), 8 + (i * 360) / MINOR.length, 1.5 + Math.sin(i * 1.1) * 0.4),
  size: 0.62,
}));

// Haut-Umbra : le calice et ses trois paliers
const HAUT_Y = 8.5;
const hautTiers: Realm[] = [
  ["vulgate", "La Vulgate", "Premier palier — les idées communes, rangées par cultures", "ruins", "#6fbdb8", "#dff4ef"],
  ["spires", "Les Spires", "Deuxième palier — les idées s'affinent et s'élèvent", "towers", "#2f7a76", "#d9c27a"],
  ["epiphamies", "Les Epiphamies", "Dernier palier — nuées des abstractions pures", "crystal", "#1f6b63", "#f0d98a"],
].map(([id, name, subtitle, shape, color, accent], i) => ({
  id,
  name,
  subtitle,
  group: "Haut-Umbra — Palier",
  strate: "haut" as Strate,
  rune: "haut" as RuneName,
  color,
  accent,
  shape: shape as Shape,
  pos: onRing(3.6, 30 + i * 120, HAUT_Y - 1.2 + i * 1.3),
  size: 0.55,
  parent: "highUmbra",
}));

// Le Songe : le monde des fées, à l'écart du disque
export const SONGE: [number, number, number] = [-17, 9.5, -4];
const dreamRealms: Realm[] = [
  ["nearDreaming", "Near Dreaming", "Le Songe le plus proche du monde éveillé", "lush", "#6fbdb8", "#dff4ef"],
  ["farDreaming", "Far Dreaming", "Des royaumes de rêve sans reflet dans le monde éveillé", "lush", "#2f7a76", "#d9c27a"],
  ["deepDreaming", "Deep Dreaming", "Le fond du Songe, vers Arcadia", "crystal", "#1f6b63", "#f0d98a"],
].map(([id, name, subtitle, shape, color, accent], i) => {
  const [x, y, z] = onRing(2.4, 60 + i * 120, i * 0.7 - 0.7);
  return {
    id,
    name,
    subtitle,
    group: "Le Songe",
    strate: "songe" as Strate,
    rune: "psyche" as RuneName,
    color,
    accent,
    shape: shape as Shape,
    pos: [SONGE[0] + x, SONGE[1] + y, SONGE[2] + z] as [number, number, number],
    size: 0.7,
    parent: "highUmbra",
  };
});

// Monde des morts : la Tempête, le Labyrinthe et les cinq Royaumes Sombres
const SOMBRE_Y = -8.5;
const DARK: [string, string, string, Shape, string, string][] = [
  ["tempest", "Tempest", "Tempête perpétuelle", "storm", "#2a2a35", "#9fc9ff"],
  ["labyrinthe", "Labyrinthe", "Ruines labyrinthiques", "maze", "#4a4a42", "#7bbf7b"],
  ["stygie", "Royaume de Fer (Stygie)", "Forteresse de fer gothique", "fortress", "#2e2e2e", "#a0a0a8"],
  ["jade", "Royaume de Jade", "Architecture de jade", "towers", "#1f5c47", "#6fe3b8"],
  ["obsidienne", "Royaume d'Obsidienne", "Verre volcanique noir", "crystal", "#0d0d10", "#8a6fc0"],
  ["ivoire", "Royaume d'Ivoire", "Architecture d'ivoire", "ruins", "#d8cdb0", "#f5efe0"],
  ["argile", "Royaume d'Argile", "Ruines d'argile craquelée", "rock", "#8a6a4a", "#c9a878"],
];
const darkRealms: Realm[] = DARK.map(([id, name, subtitle, shape, color, accent], i) => ({
  id,
  name,
  subtitle,
  group: id === "tempest" || id === "labyrinthe" ? "Monde des morts" : "Monde des morts — Royaume Sombre",
  strate: "sombre",
  rune: "oblivion",
  color,
  accent,
  shape,
  pos: onRing(5, i * (360 / DARK.length) + 10, SOMBRE_Y + Math.sin(i * 1.4) * 0.7),
  size: shape === "storm" ? 0.9 : 0.55,
  parent: "underworld",
}));

// Umbra lointaine : le Wyrm et ses trois têtes, au-delà de l'Horizon
const DEEP: [string, string, string, Shape, string, string, number][] = [
  ["malfeas", "Malfeas", "Forteresse-créature colossale, royaume du Wyrm", "fortress", "#2a0a0a", "#d6304a", 95],
  ["beastofwar", "Beast-of-War", "Bête de guerre blindée", "rock", "#3a1a1a", "#c95a3a", 150],
  ["defilerwyrm", "Defiler Wyrm", "Dragon serpentin corrompu", "serpent", "#2a3a1a", "#8a5ac9", 320],
  ["eaterofsouls", "Eater-of-Souls", "Spectre dévoreur d'âmes", "crystal", "#0a0a0f", "#e8e8f0", 15],
];
const deepRealms: Realm[] = DEEP.map(([id, name, subtitle, shape, color, accent, deg]) => ({
  id,
  name,
  subtitle,
  group: `Umbra lointaine — ${id === "malfeas" ? "Royaume du Wyrm" : "Entité, tête du Wyrm"}`,
  strate: "lointaine",
  rune: "oblivion",
  color,
  accent,
  shape,
  pos: onRing(R.lointaine, deg, 2.4),
  size: id === "malfeas" ? 1.3 : 1,
  parent: "horizon",
}));

export const REALMS: Realm[] = [
  { id: "earth", name: "Terre — Penumbra", subtitle: "Le monde matériel et son reflet immédiat", group: "Centre", strate: "centre", rune: "terre", color: "#3f8fa0", accent: "#9fe3c0", shape: "earth", pos: [0, 1.6, 0], size: 1.5 },
  { id: "highUmbra", name: "Haut-Umbra", subtitle: "Les Contrées Astrales : Vulgate, Spires et Epiphamies", group: "Haut-Umbra", strate: "haut", rune: "haut", color: "#3aa79a", accent: "#bff3e8", shape: "chalice", pos: [0, HAUT_Y - 2, 0], size: 0.8 },
  ...hautTiers,
  ...dreamRealms,
  ...minorRealms,
  ...sphereRealms,
  { id: "horizon", name: "Concordia — Horizon", subtitle: "Bastion des Traditions Mystiques, entre l'Umbra proche et l'Umbra lointaine", group: "Horizon", strate: "horizon", rune: "horizon", color: "#7a6a2c", accent: "#e8d488", shape: "towers", pos: onRing(R.horizon, 150, 1.8), size: 1.1 },
  { id: "autochthonia", name: "Autochthonia", subtitle: "Forteresse-monde de la Technocratie, cachée derrière le Soleil", group: "Horizon — Zone technocratique", strate: "horizon", rune: "matiere", color: "#3a3a3a", accent: "#e08a3a", shape: "fortress", pos: onRing(R.horizon, 212, 1.8), size: 0.9 },
  { id: "underworld", name: "Monde des morts — Sombre Contrée", subtitle: "Reflet mort de notre monde, au-dessus de la Tempête et de l'Oubli", group: "Monde des morts", strate: "sombre", rune: "oblivion", color: "#3a3a40", accent: "#a6a2b8", shape: "bowl", pos: [0, SOMBRE_Y, 0], size: 1.5 },
  ...darkRealms,
  ...deepRealms,
  { id: "paradoxe", name: "Royaumes du Paradoxe", subtitle: "Prisons personnelles nées du contrecoup, chacune à l'image de la faute", group: "Umbra lointaine — Royaumes personnels", strate: "lointaine", rune: "entropie", color: "#2c1a4a", accent: "#b87fe0", shape: "crystal", pos: onRing(R.lointaine, 345, 2.2), size: 0.75, parent: "underworld" },
];

export const realmById = new Map(REALMS.map((r) => [r.id, r]));

export const realmColor = (r: Realm) => r.accent;

/** Codes de déblocage de l'ancien site (le MJ les donne à la table). */
export const UNLOCK_CODES: Record<string, string> = {
  MERCURE7: "mercury", CHRONOS: "saturn", ONEIROS: "neptune", PNEUMA: "uranus", ENTROPIA: "pluto",
  QUINTESSENCE: "moon", GENESIS: "venus", TERRAFIRMA: "jupiter", IGNIS: "mars", CONCORDIA: "horizon",
  STYGIA: "underworld", ASTRALIS: "highUmbra",
  EREBOS: "erebus", MYTHOS: "legendaire", AESTAS: "ete", LUPUS: "wolfshome", PANGAEA: "pangaea",
  FLUXUS: "flux", BELLONA: "battleground", VORAGO: "abyss", FUROR: "atrocity", AETHER: "aetherial",
  CICATRIX: "scar", SILICA: "cyberrealm", AUTOMATA: "autochthonia",
};

/** Un royaume est visible quand il est révélé, et son royaume parent aussi. */
export function isVisible(r: Realm, unlocked: Set<string>) {
  return unlocked.has(r.id) && (!r.parent || unlocked.has(r.parent));
}

export interface Discoveries { list?: string[] }

export function changeDiscovery(backend: Backend, realm: Realm, open: boolean) {
  return backend.modifyDoc<Discoveries>("shared/unlocked", doc => {
    const next = new Set(doc?.list ?? ["earth"]);
    if (open) {
      if (realm.parent && !next.has(realm.parent)) throw new Error("Le royaume parent est encore caché.");
      next.add(realm.id);
    } else if (realm.id !== "earth") {
      next.delete(realm.id);
    }
    return { list: [...next] };
  });
}
