/**
 * La Chronique : séances, PNJ, factions, documents, codex et événements, reliés entre eux
 * et aux lieux et aux personnages par des mentions « @ » écrites dans le texte.
 *
 * Toutes les fiches vivent dans la collection `journal` (celle de l'ancien carnet) : une entrée
 * sans `kind` est une séance, et son ancien champ `content` sert de récit.
 */

export type FicheKind = "seance" | "pnj" | "faction" | "document" | "codex" | "evenement";

export interface Fiche {
  kind?: FicheKind;
  title?: string;
  lead?: string;
  recap?: string;
  revealedAt?: number;
  place?: string;
  relationship?: string;
  present?: string[];
  /** Texte avec mentions `@[Libellé](type:id)`. */
  body?: string;
  /** Ancien carnet : récit d'une séance. */
  content?: string;
  /** Caché aux joueurs (préparation du MJ). */
  hidden?: boolean;
  /** Révélé à certains personnages seulement (uid des joueurs). */
  only?: string[];
  /** Séance : numéro et date réelle (AAAA-MM-JJ). */
  number?: number;
  date?: string;
  /** Codex : rubrique (« Traditions », « Lieux de pouvoir »…). */
  category?: string;
  /** uid de qui a créé la fiche. */
  createdBy?: string;
  /** PNJ, faction, document : image (adresse web, ou chemin dans le site comme `maps/…`). */
  image?: string;
  /** PNJ : sa faction (identifiant de fiche). */
  faction?: string;
  /** Document : nature. */
  docType?: DocType;
  /** Quand, dans le monde (« 1767 », « 31 oct. 1999 »), la saison (séances et événements), et pour un événement la séance où il s'est joué. */
  when?: string;
  season?: string;
  seance?: string;
  timelineOrder?: number;
  createdAt?: number;
  updatedAt?: number;
}

export type DocType = "lettre" | "photo" | "presse" | "grimoire" | "rapport" | "autre";
export const DOC_TYPES: { id: DocType; label: string }[] = [
  { id: "lettre", label: "Lettre" },
  { id: "photo", label: "Photographie" },
  { id: "presse", label: "Coupure de presse" },
  { id: "grimoire", label: "Grimoire" },
  { id: "rapport", label: "Rapport" },
  { id: "autre", label: "Autre" },
];

export const KINDS: { id: FicheKind; label: string; plural: string; fresh: string }[] = [
  { id: "seance", label: "Séance", plural: "Séances", fresh: "Séance" },
  { id: "pnj", label: "PNJ", plural: "PNJ", fresh: "Nouveau PNJ" },
  { id: "faction", label: "Faction", plural: "Factions", fresh: "Nouvelle faction" },
  { id: "document", label: "Document", plural: "Documents", fresh: "Nouveau document" },
  { id: "codex", label: "Codex", plural: "Codex", fresh: "Nouvelle entrée" },
  { id: "evenement", label: "Événement", plural: "Chronologie", fresh: "Nouvel événement" },
];
export const kindOf = (f: Fiche): FicheKind => f.kind ?? "seance";
export const kindLabel = (k: FicheKind) => KINDS.find((x) => x.id === k)!.label;

export const chroniquePaths = {
  fiches: "journal",
  fiche: (id: string) => `journal/${id}`,
  /** Notes privées d'un joueur sur une fiche. */
  myNote: (uid: string, id: string) => `users/${uid}/chronique/${id}`,
  /** Page de co-écriture de la table (sans fiche). */
  tableDoc: "table",
};

/** Texte d'une fiche, quel que soit son âge. */
export const ficheBody = (f: Fiche) => f.body ?? f.content ?? "";
export const ficheTitle = (f: Fiche) => f.title?.trim() || (kindOf(f) === "seance" ? "Séance sans titre" : "Sans titre");

/** Le joueur `uid` voit-il cette fiche ? (le MJ voit tout) */
export const ficheVisible = (f: Fiche, isMj: boolean, uid: string) => isMj || (!f.hidden && (!f.only?.length || f.only.includes(uid)));

// ---------------------------------------------------------------- mentions

/** Ce qu'une mention désigne : une fiche, un lieu (clé de carte) ou un personnage joueur (uid). */
export type RefType = "f" | "lieu" | "pj";
export interface Ref {
  type: RefType;
  id: string;
}
export const refKey = (r: Ref) => `${r.type}:${r.id}`;

export type Segment = { text: string } | { mention: Ref; label: string };

const MENTION = /@\[([^\]\n]{1,80})\]\((f|lieu|pj):([^)\s]{1,120})\)/g;

/** Écrit une mention dans le texte. Les crochets du libellé sont retirés pour ne pas casser la syntaxe. */
export const mentionToken = (label: string, ref: Ref) => `@[${label.replace(/[[\]\n]/g, "").trim()}](${ref.type}:${ref.id})`;

/** Découpe un texte en morceaux de texte et mentions. */
export function parseMentions(text: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(MENTION)) {
    if (m.index! > last) out.push({ text: text.slice(last, m.index) });
    out.push({ mention: { type: m[2] as RefType, id: m[3] }, label: m[1] });
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

/** Toutes les références d'un texte, sans doublon. */
export function refsIn(text: string): Ref[] {
  const seen = new Map<string, Ref>();
  for (const s of parseMentions(text)) if ("mention" in s) seen.set(refKey(s.mention), s.mention);
  return [...seen.values()];
}

/** Le texte lisible, mentions remplacées par leur libellé (recherche, extraits). */
export const plainText = (text: string) => parseMentions(text).map((s) => ("text" in s ? s.text : s.label)).join("");

/** Les fiches dont le texte mentionne `ref`. */
export function backlinks<T extends { id: string; data: Fiche }>(fiches: T[], ref: Ref): T[] {
  const key = refKey(ref);
  return fiches.filter((f) => refsIn(ficheBody(f.data)).some((r) => refKey(r) === key));
}

/** Ne proposer que les renvois qui ne sont pas déjà accessibles sur cette fiche. */
export function additionalBacklinks<T extends { id: string }>(
  incoming: T[], mentions: Ref[], linked: { id: string }[],
): T[] {
  const shown = new Set(linked.map(f => f.id));
  for (const ref of mentions) if (ref.type === "f") shown.add(ref.id);
  return incoming.filter(f => !shown.has(f.id));
}

/** Pour comparer sans casse ni accents. */
export const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/**
 * Mention en cours de frappe juste avant le curseur : « @Ail » → { start, query: "Ail" }.
 * Le libellé cherché peut contenir des espaces, pas de retour à la ligne ni de second @.
 */
export function pendingMention(text: string, caret: number): { start: number; query: string } | null {
  const before = text.slice(0, caret);
  const at = before.lastIndexOf("@");
  if (at < 0) return null;
  if (at > 0 && !/[\s([{«"'’]/.test(before[at - 1])) return null;
  const query = before.slice(at + 1);
  if (query.length > 40 || /[\n@[\]()]/.test(query) || /\s{2}/.test(query)) return null;
  return { start: at, query };
}

const MONTHS = ["janv", "fevr", "mars", "avr", "mai", "juin", "juil", "aout", "sept", "oct", "nov", "dec"];

/** Clé de tri d'une date du monde écrite librement (« 1767 », « 31 octobre 1999 », « été 1888 »). */
export function whenKey(when?: string): number {
  if (!when) return Number.POSITIVE_INFINITY;
  const w = fold(when);
  const year = /(-?\d{3,4})(?!\d)/.exec(w);
  if (!year) return Number.POSITIVE_INFINITY;
  const month = MONTHS.findIndex((m) => new RegExp(`\\b${m}`).test(w)) + 1;
  const day = /(?:^|\D)(\d{1,2})(?:er)?\s+[a-z]/.exec(w);
  return Number(year[1]) * 10000 + month * 100 + (day && month ? Number(day[1]) : 0);
}

/** Ordre d'une liste de fiches selon leur type : séances par numéro, événements par date du monde, le reste par titre. */
export function sortFiches<T extends { data: Fiche }>(list: T[]): T[] {
  return [...list].sort((a, b) => {
    const ka = kindOf(a.data);
    if (ka === "seance" && kindOf(b.data) === "seance") return (a.data.number ?? 0) - (b.data.number ?? 0) || (a.data.date ?? "").localeCompare(b.data.date ?? "");
    if (ka === "evenement" && kindOf(b.data) === "evenement") return whenKey(a.data.when) - whenKey(b.data.when) || ficheTitle(a.data).localeCompare(ficheTitle(b.data), "fr");
    return ficheTitle(a.data).localeCompare(ficheTitle(b.data), "fr");
  });
}

export const NO_SEASON = "Hors saison";

/**
 * Les saisons dans l'ordre de la chronique : d'abord celles qui n'ont que des événements (le passé, par date du monde),
 * puis celles des séances, dans l'ordre de leur première séance ; « Hors saison » en dernier.
 */
export function seasonOrder<T extends { id: string; data: Fiche }>(fiches: T[]): string[] {
  const firstSeance = new Map<string, number>();
  const firstWhen = new Map<string, number>();
  const seanceSeason = new Map(fiches.filter((f) => kindOf(f.data) === "seance").map((f) => [f.id, f.data.season?.trim() || NO_SEASON]));
  for (const f of fiches) {
    const k = kindOf(f.data);
    if (k !== "seance" && k !== "evenement") continue;
    const season = seasonOf(f, seanceSeason);
    if (k === "seance") firstSeance.set(season, Math.min(firstSeance.get(season) ?? Infinity, f.data.number ?? Infinity));
    firstWhen.set(season, Math.min(firstWhen.get(season) ?? Infinity, whenKey(f.data.when)));
  }
  const all = [...new Set([...firstSeance.keys(), ...firstWhen.keys()])].filter((s) => s !== NO_SEASON);
  const past = all.filter((s) => !firstSeance.has(s)).sort((a, b) => firstWhen.get(a)! - firstWhen.get(b)! || a.localeCompare(b, "fr"));
  const played = all.filter((s) => firstSeance.has(s)).sort((a, b) => firstSeance.get(a)! - firstSeance.get(b)! || a.localeCompare(b, "fr"));
  return [...past, ...played, ...(firstWhen.has(NO_SEASON) ? [NO_SEASON] : [])];
}

/** Saison d'une séance ou d'un événement (un événement sans saison prend celle de sa séance). */
export function seasonOf(f: { data: Fiche }, seanceSeason: Map<string, string>): string {
  if (kindOf(f.data) === "evenement" && f.data.seance && seanceSeason.has(f.data.seance)) return seanceSeason.get(f.data.seance)!;
  return f.data.season?.trim() || NO_SEASON;
}

/** Début lisible d'un texte, coupé au mot. */
export function excerpt(text: string, max = 220) {
  const t = plainText(text).replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return t.slice(0, t.lastIndexOf(" ", max)).replace(/[,;:.]$/, "") + "…";
}

/** Date de séance lisible (« 21 nov. 2026 ») ; une valeur illisible reste telle quelle. */
export function formatDate(date?: string) {
  if (!date) return "";
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

/** Image d'une fiche : adresse web telle quelle, chemin du site préfixé par la base. */
export const assetUrl = (src: string) => (/^(https?:|data:)/.test(src) ? src : `${import.meta.env.BASE_URL}${src.replace(/^\//, "")}`);
