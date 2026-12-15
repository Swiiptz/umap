import { GM_UID } from "../config";
import { xpTotals, type Character, type XpEntry } from "../rules/m20";
import type { Backend } from "./backend";

export function awardXp(backend: Backend, players: string[], entries: XpEntry[]) {
  const paths = [...new Set(players)].filter(id => id !== GM_UID && id && !id.includes("/")).map(id => `characters/${id}`);
  if (!paths.length || !entries.length || entries.some(e => !Number.isSafeInteger(e.delta) || e.delta < 1)) {
    throw new Error("Attribution invalide.");
  }
  const value = entries.reduce((sum,e) => sum + e.delta, 0);
  return backend.modifyDoc<Character>(paths, c => {
    if (!c) throw new Error("Une fiche n’est plus disponible.");
    return { xp: xpTotals(c).available + value, xpLog: [...(c.xpLog ?? []), ...entries] };
  });
}
