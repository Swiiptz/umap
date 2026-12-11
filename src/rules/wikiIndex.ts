import { BACKGROUND_ALIASES } from "./m20";
import { RULES, ruleFor } from "./wiki";

function normalise(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

const slugFor = (name: string) => normalise(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const categories = [
  { title: "Système et création", label: "Jouer et créer un mage", rune: "sceau", kinds: ["Système de jeu", "Règle de création", "Création et progression", "Progression"] },
  { title: "Magie et focus", label: "Magie et Sphères", rune: "prime", kinds: ["Règle de magie", "Sphère", "Pratique magique", "Avantage", "Réserve"] },
  { title: "Attributs et capacités", label: "Attributs et capacités", rune: "psyche", kinds: ["Attribut", "Talent", "Compétence", "Connaissance", "Capacité maison"] },
  { title: "Santé", label: "Combat et santé", rune: "vie", kinds: ["État"] },
  { title: "Historiques et équipement", label: "Historiques et équipement", rune: "matiere", kinds: ["Historique", "Équipement"] },
  { title: "Identité et factions", label: "Identité et factions", rune: "correspondance", kinds: ["Identité", "Essence", "Archétype", "Affiliation", "Tradition", "Convention", "Disparates"] },
] as const;
const entries = Object.entries(RULES).map(([name, entry]) => ({ name, slug: slugFor(name), entry }));
const bySlug = new Map(entries.map(article => [article.slug, article]));
const firstName = new Map([...entries].reverse().map(({ name, entry }) => [entry, name]));
const searchText = (text: string) => normalise(text).replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/[’‘]/g, "'");
const searchIndex = entries.map(({ name, entry }) => ({
  entry,
  text: searchText([name, ...Object.keys(BACKGROUND_ALIASES).filter(alias => BACKGROUND_ALIASES[alias] === name), entry.kind, entry.text, ...(entry.archsphere?.map(rank => ["Masters of the Art", "rang " + rank.rank, rank.title, rank.englishTitle, rank.text, rank.english, ...(rank.context?.map(part => part.text + " " + part.english) ?? [])].join(" ")) ?? []), ...(entry.original?.paragraphs ?? []), ...(entry.original?.ranks ?? []), entry.original?.archmastery ?? "", ...(entry.original?.sphereRanks?.map(rank => rank.title + " " + rank.text) ?? []), ...(entry.levels ?? []),
    ...(entry.sections?.map(section => section.title + " " + section.text) ?? [])].join(" ")),
}));

export function ruleArticle(slug: string) {
  return bySlug.get(slug);
}

export function rulePath(name: string) {
  const entry = ruleFor(name);
  if (!entry) return undefined;
  const canonical = BACKGROUND_ALIASES[name] ?? name;
  return "/regles/" + slugFor(Object.hasOwn(RULES, canonical) ? canonical : firstName.get(entry)!);
}

export const wikiSections = categories.map(({ title, label, rune, kinds }) => ({
  title, label, rune,
  articles: entries.filter(({ name, entry }) => firstName.get(entry) === name &&
    (name === "Combat" ? title === "Santé" : kinds.some(kind => kind === entry.kind)))
    .sort((a, b) => a.name.localeCompare(b.name, "fr")),
}));

export function searchRules(query: string) {
  const words = searchText(query).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return wikiSections;
  const matches = new Set(searchIndex.filter(({ text }) => words.every(word => text.includes(word))).map(({ entry }) => entry));
  return wikiSections.map(section => ({ ...section, articles: section.articles.filter(({ entry }) => matches.has(entry)) }));
}
