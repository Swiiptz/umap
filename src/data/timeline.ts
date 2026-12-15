import type { Backend, DocSnapshot } from "./backend";
import { chroniquePaths, kindOf, NO_SEASON, seasonOf, sortFiches, type Fiche } from "./chronique";

type Entry = DocSnapshot<Fiche>;

/** La première personnalisation fige l'ordre d'un groupe, sans renuméroter les séances. */
export function timelineOrder(items: Entry[]) {
  return sortFiches(items).sort((a,b) => (a.data.timelineOrder ?? Infinity) - (b.data.timelineOrder ?? Infinity));
}

export async function moveEntry(backend: Backend, items: Entry[], id: string, target: string, after: boolean) {
  const source = items.find(f => f.id === id);
  const event = source && kindOf(source.data) === "evenement";
  const dest = items.find(f => f.id === target);
  const heading = target.startsWith("season:");
  if (!source || id === target || (!heading && !dest)) return;
  const sessions = new Map(items.filter(s => kindOf(s.data) === "seance").map(s => [s.id, s.data.season?.trim() || NO_SEASON]));
  const season = heading ? target.slice(7) : seasonOf(dest!,sessions);
  const seance = !event || heading ? "" : sessions.has(target) ? target : dest!.data.seance || "";
  const siblings = timelineOrder(items.filter(f =>
    f.id !== id && kindOf(f.data) === kindOf(source.data) && (event ? (f.data.seance || "") === seance : true)
    && (seance || seasonOf(f,sessions) === season)));
  const at = siblings.findIndex(f => f.id === target);
  siblings.splice(at < 0 ? 0 : at + Number(after),0,source);
  const positions = new Map(siblings.map((f,i) => [chroniquePaths.fiche(f.id),i]));
  const changed = siblings.flatMap((f,i) => f === source || f.data.timelineOrder !== i ? [chroniquePaths.fiche(f.id)] : []);
  await backend.modifyDoc<Fiche>(changed, (current,path) => {
    if (!current) throw new Error("Fiche absente");
    const placement = path === chroniquePaths.fiche(id) ? {
      season: seance || season === NO_SEASON ? "" : season,
      ...(event ? { seance } : {}),
    } : {};
    return { ...placement, timelineOrder:positions.get(path)! };
  });
}
