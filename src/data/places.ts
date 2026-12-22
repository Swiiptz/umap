/**
 * Cartes 2D des lieux. Les chemins Firestore sont ceux de l'ancien site (atlas_map_2d) :
 * points `realms/{clé}/pins`, traits de surligneur `realms/{clé}/strokes`,
 * description `realms/{clé}/info/description`, notes personnelles `users/{uid}/notes/{clé}`.
 */

export interface PlaceMap {
  /** Clé Firestore de la carte (identique à l'ancien site). */
  key: string;
  /** Royaume de l'Atlas qui contient ce lieu. */
  realm: string;
  name: string;
  subtitle: string;
  floor?: string;
  image: string;
  width: number;
  height: number;
  /** Mètres représentés par un pixel de l'image, lus sur l'échelle imprimée. */
  scale?: number;
  /** Carte qui contient celle-ci (Édimbourg › Vieille Ville › Taverne). Absente : carte principale du royaume. */
  parent?: string;
}

export const PLACE_MAPS: PlaceMap[] = [
  {
    key: "edinburgh",
    realm: "earth",
    name: "Édimbourg",
    subtitle: "Ville de départ de la chronique",
    image: "maps/edinburgh.png",
    width: 1448,
    height: 1086,
    scale: 2.41,
  },
];

/** Toutes les cartes : celles livrées avec le site puis celles ajoutées par le MJ. */
export const allMaps = (custom?: CustomMaps | null) => [...PLACE_MAPS, ...(custom?.list ?? []).filter((m) => !PLACE_MAPS.some((p) => p.key === m.key))];
export const isBuiltinMap = (key: string) => PLACE_MAPS.some((m) => m.key === key);

/** Parente réelle d'une carte : ignorée si elle n'existe plus ou n'est pas dans le même royaume. */
const parentOf = (maps: PlaceMap[], m: PlaceMap) => {
  const p = m.parent ? maps.find((x) => x.key === m.parent) : undefined;
  return p && p.realm === m.realm && p.key !== m.key ? p : undefined;
};

/** Les ancêtres d'une carte, du plus haut au plus proche (sans boucle même si les données en contiennent une). */
export function mapAncestors(maps: PlaceMap[], m: PlaceMap): PlaceMap[] {
  const chain: PlaceMap[] = [];
  const seen = new Set([m.key]);
  for (let p = parentOf(maps, m); p && !seen.has(p.key); p = parentOf(maps, p)) {
    seen.add(p.key);
    chain.unshift(p);
  }
  return chain;
}

/** Vrai si, en remontant les parentes, on retombe sur une carte déjà vue (données incohérentes). */
const inCycle = (maps: PlaceMap[], m: PlaceMap) => {
  const seen = new Set([m.key]);
  for (let p = parentOf(maps, m); p; p = parentOf(maps, p)) {
    if (seen.has(p.key)) return true;
    seen.add(p.key);
  }
  return false;
};

/** Cartes principales d'un royaume : celles sans parente valable (ou prises dans une boucle, pour ne jamais les perdre). */
export const rootMaps = (maps: PlaceMap[], realm: string) => maps.filter((m) => m.realm === realm && (!parentOf(maps, m) || inCycle(maps, m)));

/** Cartes directement contenues dans une carte. */
export const childMaps = (maps: PlaceMap[], key: string) => maps.filter((m) => m.key !== key && parentOf(maps, m)?.key === key);

/** Nombre de cartes contenues, à tous les niveaux. */
export function descendantCount(maps: PlaceMap[], key: string, seen = new Set<string>([key])): number {
  return childMaps(maps, key).reduce((n, c) => (seen.has(c.key) ? n : (seen.add(c.key), n + 1 + descendantCount(maps, c.key, seen))), 0);
}

/** Cartes d'un royaume dans l'ordre de l'arbre, avec leur profondeur (pour les listes de choix). */
export function mapTree(maps: PlaceMap[], realm: string): { map: PlaceMap; depth: number }[] {
  const out: { map: PlaceMap; depth: number }[] = [];
  const seen = new Set<string>();
  const walk = (m: PlaceMap, depth: number) => {
    if (seen.has(m.key)) return;
    seen.add(m.key);
    out.push({ map: m, depth });
    childMaps(maps, m.key)
      .sort((a, b) => a.name.localeCompare(b.name, "fr"))
      .forEach((c) => walk(c, depth + 1));
  };
  rootMaps(maps, realm)
    .sort((a, b) => a.name.localeCompare(b.name, "fr"))
    .forEach((m) => walk(m, 0));
  return out;
}

/** Une carte et toutes celles qu'elle contient : on ne peut pas ranger une carte dans l'une d'elles. */
export const mapAndDescendants = (maps: PlaceMap[], key: string) => {
  const keys = new Set([key]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const m of maps) if (m.parent && keys.has(m.parent) && !keys.has(m.key)) (keys.add(m.key), (grew = true));
  }
  return keys;
};

/** URL d'image d'une carte : chemin relatif au site, ou adresse complète. */
// Un nom CSS stable, y compris pour les cartes dont la clé commence par un chiffre.
export const mapTransition = (key: string) => "place-" + CSS.escape(key);
export const mapImage = (m: PlaceMap) => (/^https?:/.test(m.image) ? m.image : `${import.meta.env.BASE_URL}${m.image}`);

/** Clé de carte lisible à partir d'un nom (« Holyrood Palace » → « holyrood-palace »). */
export const slugify = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "carte";

/** Le point (x, y) en pixels est-il dévoilé par le brouillard ? */
export function isRevealed(fog: Fog | null | undefined, x: number, y: number): boolean {
  if (!fog?.enabled) return true;
  const strokes = fog.reveals ?? [];
  for (let i = strokes.length - 1; i >= 0; i--) {
    const r = strokes[i];
    const p = r.p;
    const rad = r.w / 2;
    if (p.length === 2 && Math.hypot(x - p[0], y - p[1]) <= rad) return !r.cover;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i], ay = p[i + 1], bx = p[i + 2], by = p[i + 3];
      const dx = bx - ax, dy = by - ay;
      const t = dx || dy ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))) : 0;
      if (Math.hypot(x - (ax + t * dx), y - (ay + t * dy)) <= rad) return !r.cover;
    }
  }
  return false;
}

/** Allège un tracé : ne garde un point que s'il s'éloigne assez du précédent. */
export function thin(points: { x: number; y: number }[], min = 4) {
  const out: { x: number; y: number }[] = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= min) out.push({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 });
  }
  return out;
}

/** Pictogrammes des points. L'ancien site stockait des emoji : ils sont lus via PIN_ICON_ALIASES. */
export const PIN_ICONS = ["lieu", "taverne", "combat", "savoir", "rituel", "regard", "etoile", "mort", "magie", "maison", "soin", "nuit"] as const;
export type PinIcon = (typeof PIN_ICONS)[number];

export const PIN_ICON_LABEL: Record<PinIcon, string> = {
  lieu: "Lieu notable",
  taverne: "Taverne",
  combat: "Combat",
  savoir: "Savoir",
  rituel: "Rituel",
  regard: "Surveillance",
  etoile: "Important",
  mort: "Danger",
  magie: "Magie",
  maison: "Refuge",
  soin: "Soins",
  nuit: "Nuit",
};

const PIN_ICON_ALIASES: Record<string, PinIcon> = {
  "🏛️": "lieu",
  "🍺": "taverne",
  "⚔️": "combat",
  "📖": "savoir",
  "🕯️": "rituel",
  "👁️": "regard",
  "⭐": "etoile",
  "💀": "mort",
  "🔮": "magie",
  "🏠": "maison",
  "⚕️": "soin",
  "🌙": "nuit",
};

export const pinIcon = (icon: string | undefined): PinIcon =>
  (PIN_ICONS as readonly string[]).includes(icon ?? "") ? (icon as PinIcon) : (PIN_ICON_ALIASES[icon ?? ""] ?? "lieu");

/** Couleurs des points et du surligneur : celles de l'ancien site, pour que les données existantes gardent leur teinte. */
export const PIN_COLORS = ["#c9a227", "#5fd6c2", "#d6704f", "#a878d6", "#7bbf9a", "#7c93d6", "#b0938f", "#e8e8f0"];
export const HIGHLIGHT_COLORS = ["#f5e050", "#ff7ab8", "#6bdb8a", "#6bc4ff", "#ffab5c"];

/** Noms lisibles des couleurs, pour les lecteurs d'écran et les infobulles. */
export const COLOR_NAME: Record<string, string> = {
  "#c9a227": "Or",
  "#5fd6c2": "Turquoise",
  "#d6704f": "Corail",
  "#a878d6": "Améthyste",
  "#7bbf9a": "Sauge",
  "#7c93d6": "Bleu",
  "#b0938f": "Rose cendré",
  "#e8e8f0": "Ivoire",
  "#f5e050": "Jaune",
  "#ff7ab8": "Rose",
  "#6bdb8a": "Vert",
  "#6bc4ff": "Bleu ciel",
  "#ffab5c": "Orange",
};
export const HIGHLIGHT_WIDTHS = [8, 16, 28];

export type PinKind = "pin" | "label" | "model";

/** Lien d'un point vers une autre carte ou un royaume de l'Atlas. */
export interface PinLink {
  map?: string;
  realm?: string;
}

export const PLANES = ["Physique","Spirituel","Magique","Politique","Enquête"] as const;
export type Plane = typeof PLANES[number];
export interface Pin {
  ficheIds?: string[];
  locked?: boolean;
  visited?: boolean;
  photos?: string[];
  glow?: boolean;
  planes?: Plane[];
  /** Point (par défaut), texte posé sur la carte, ou modèle 3D. */
  kind?: PinKind;
  name: string;
  /** Position relative à l'image, de 0 à 1. */
  x: number;
  y: number;
  icon?: string;
  color?: string;
  tags?: string[];
  notes?: string;
  /** Point visible du MJ seul (masquage d'interface : les règles Firestore ne le protègent pas). */
  hidden?: boolean;
  /** Révélé à certains personnages seulement (uid des joueurs) ; absent = toute la table. */
  only?: string[];
  /** Modèle 3D : identifiant du catalogue, orientation en degrés, facteur de taille. */
  model?: string;
  rotation?: number;
  size?: number;
  link?: PinLink;
  /** Passage fermé par le MJ : visible, mais les joueurs ne peuvent pas le traverser. */
  sealed?: boolean;
  revealedAt?: number;
  createdBy?: string;
  updatedBy?: string;
}

export interface Stroke {
  /** Trait de surligneur (par défaut) ou zone nommée fermée, tracée par le MJ. */
  kind?: "zone";
  name?: string;
  hidden?: boolean;
  /** Zone révélée à certains personnages seulement. */
  only?: string[];
  color: string;
  width: number;
  /** Points en pixels de l'image. */
  points: { x: number; y: number }[];
  createdBy?: string;
}

/** Brouillard de guerre : la carte est voilée, sauf là où le MJ a dévoilé (traits de pinceau). */
export interface Fog {
  enabled?: boolean;
  /** Chaque dévoilement : largeur du pinceau et points à plat [x, y, x, y…] en pixels de l'image. */
  reveals?: { w: number; p: number[]; cover?: boolean }[];
}

/** Notes personnelles d'un lieu, avec les points privés de l'utilisateur. */
export interface PlaceNotes {
  text?: string;
  tags?: string[];
  pins?: Record<string, Pin>;
  updatedAt?: number;
}

/** Cartes ajoutées par le MJ (document partagé). */
/**
 * À qui chaque carte est ouverte : `"all"` (toute la table) ou la liste des personnages (leur uid).
 * Une carte absente de la liste est ouverte à tous : les cartes d'avant cette règle restent visibles.
 */
export type MapOpen = "all" | string[];
export interface MapAccess {
  open?: Record<string, MapOpen>;
}
export const isOpenTo = (access: MapAccess | null | undefined, key: string, uid: string) => {
  const o = access?.open?.[key];
  return o === undefined || o === "all" || o.includes(uid);
};

export function orderedMaps(maps: PlaceMap[], keys: string[] = []) {
  const ranks = new Map(keys.map((key,i) => [key,i]));
  return [...maps].sort((a,b) => (ranks.get(a.key) ?? keys.length) - (ranks.get(b.key) ?? keys.length));
}

export function moveMap(keys: string[], key: string, target: number) {
  const from = keys.indexOf(key);
  if (from < 0 || target < 0 || target >= keys.length) return keys;
  const next = [...keys];
  next.splice(from,1);
  next.splice(target,0,key);
  return next;
}

export interface CustomMaps {
  order?: Record<string, string[]>;
  list?: PlaceMap[];
}

/** Favoris de l'utilisateur, rangés avec ses notes (chemin déjà autorisé pour chacun). */
export interface Favorites {
  maps?: string[];
  /** « clé de carte/id du point » */
  pins?: string[];
}

export const paths = {
  pins: (key: string) => `realms/${key}/pins`,
  pin: (key: string, id: string) => `realms/${key}/pins/${id}`,
  strokes: (key: string) => `realms/${key}/strokes`,
  stroke: (key: string, id: string) => `realms/${key}/strokes/${id}`,
  description: (key: string) => `realms/${key}/info/description`,
  notes: (uid: string, key: string) => `users/${uid}/notes/${key}`,
  favorites: (uid: string) => `users/${uid}/notes/favoris`,
  fog: (key: string) => `realms/${key}/info/fog`,
  customMaps: "shared/maps",
  mapAccess: "shared/mapAccess",
  spotlight: "shared/spotlight",
  pions: "pions",
  pion: (id: string) => `pions/${id}`,
};

/**
 * Pion sur une carte : celui d'un personnage (id = uid du joueur, un seul, sur une carte à la fois)
 * ou un PNJ posé par le MJ (id libre, `npc`).
 */
export interface Pion {
  portrait?: string;
  map: string;
  x: number;
  y: number;
  name: string;
  color: string;
  npc?: boolean;
  /** PNJ posé par un joueur : son uid. Lui et le MJ peuvent le modifier. */
  by?: string;
  /** PNJ : son entrée dans la Chronique. */
  fiche?: string;
  /** PNJ caché aux joueurs. */
  hidden?: boolean;
  updatedAt?: number;
}

/** Ce lecteur voit-il ce pion ? Un joueur ne voit ni un PNJ caché, ni un PNJ resté dans le brouillard. */
export const pionSeen = (p: Pion, map: PlaceMap, fog: Fog | null | undefined, isMj: boolean) =>
  isMj || !p.npc || (fog !== undefined && !p.hidden && isRevealed(fog, p.x * map.width, p.y * map.height));

/** Le pion porte-t-il le nom de sa fiche ? Sinon le PNJ est incognito : rien ne le relie pour un joueur. */
export const knownAs = (p: Pion, title: string) => p.name.trim() === title.trim();

/** « Montrer à la table » : le MJ amène les joueurs connectés sur une carte, centrée sur un point. */
export interface Spotlight {
  map: string;
  x: number;
  y: number;
  /** Agrandissement par rapport à la carte entière. */
  zoom: number;
  /** Élément à ouvrir à l'arrivée (clé d'élément ou de pion). */
  item?: string;
  at: number;
}

/** Ce joueur voit-il cet élément réservé ? (le MJ voit tout) */
export const seenBy = (only: string[] | undefined, uid: string) => !only?.length || only.includes(uid);

/** Couleur stable d'un personnage, tirée de son identifiant. */
export const pionColor = (id: string) => PIN_COLORS[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % (PIN_COLORS.length - 1)];
/** Initiales d'un nom, pour la face du pion. */
export const pionInitials = (name: string) =>
  name
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().replace(/-/g, "").slice(0, 20) : Math.random().toString(36).slice(2, 22);

/** Chemin SVG lissé d'un trait. */
export function strokePath(points: { x: number; y: number }[]): string {
  if (!points.length) return "";
  const [first, ...rest] = points;
  return `M${first.x.toFixed(1)} ${first.y.toFixed(1)}` + rest.map((p) => `L${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");
}

/** Bascule un élément dans une liste de favoris. */
export function toggleFavorite(list: string[] | undefined, id: string): string[] {
  const l = list ?? [];
  return l.includes(id) ? l.filter((x) => x !== id) : [...l, id];
}

/** Déplace le centre du rectangle sans déformer le groupe au bord de la carte. */
export function groupOffset(points: Pick<Pin,"x"|"y">[], target: Pick<Pin,"x"|"y">) {
  const offset = (axis: "x" | "y") => {
    if (!points.length) return 0;
    const values = points.map(p => p[axis]);
    const lo = Math.min(...values), hi = Math.max(...values);
    return Math.max(-lo,Math.min(1-hi,target[axis]-(lo+hi)/2));
  };
  return {x:offset("x"), y:offset("y")};
}
