import { BACKGROUND_ALIASES } from "./m20";
import { RULES, ruleFor } from "./wiki";

function normalise(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

const slugFor = (name: string) => normalise(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const categories = [
  ["Système et création", "Système de jeu", "Règle de création", "Création et progression", "Progression"],
  ["Magie et focus", "Règle de magie", "Sphère", "Pratique magique", "Avantage", "Réserve"],
  ["Attributs et capacités", "Attribut", "Talent", "Compétence", "Connaissance", "Capacité maison"],
  ["Historiques et équipement", "Historique", "Équipement"],
  ["Santé", "État"],
  ["Identité et factions", "Identité", "Essence", "Archétype", "Affiliation", "Tradition", "Convention", "Disparates"],
];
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

export const wikiSections = categories.map(([title, ...kinds]) => ({
  title,
  articles: entries.filter(({ name, entry }) => kinds.includes(entry.kind) && firstName.get(entry) === name)
    .sort((a, b) => a.name.localeCompare(b.name, "fr")),
}));

export function searchRules(query: string) {
  const words = searchText(query).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return wikiSections;
  const matches = new Set(searchIndex.filter(({ text }) => words.every(word => text.includes(word))).map(({ entry }) => entry));
  return wikiSections.map(({ title, articles }) => ({ title, articles: articles.filter(({ entry }) => matches.has(entry)) }));
}
