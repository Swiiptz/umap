import { fold } from "../../data/chronique";
import type { Candidate } from "./useChronique";

export function searchCandidates(options: Candidate[], query: string) {
  const q = fold(query.trim());
  if (!q) return options;
  const words = q.split(/\s+/);
  return options.map(c => ({c, name:fold(c.label)}))
    .filter(({c,name}) => words.every(w => (name+" "+fold(c.hint)+" "+(c.number ?? "")).includes(w)))
    .sort((a,b) => Number(b.name.startsWith(q)) - Number(a.name.startsWith(q)))
    .map(({c})=>c);
}
