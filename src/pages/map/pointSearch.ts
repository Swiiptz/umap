import { fold } from "../../data/chronique";

const normalize = (value: string) => fold(value).replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export function searchPoints<T extends { data: { name: string; tags?: string[] } }>(points: T[], query: string) {
  const phrase = normalize(query);
  const words = phrase.split(" ");
  return points.map(point => {
    const name = normalize(point.data.name);
    const text = name + " " + normalize((point.data.tags ?? []).join(" "));
    const rank = !phrase ? 0 : name === phrase ? 0 : name.startsWith(phrase) ? 1 :
      words.every(word => name.includes(word)) ? 2 : words.every(word => text.includes(word)) ? 3 : -1;
    return { point, rank };
  }).filter(hit => hit.rank >= 0)
    .sort((a, b) => a.rank - b.rank || a.point.data.name.localeCompare(b.point.data.name, "fr"))
    .map(hit => hit.point);
}
