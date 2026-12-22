import type { Backend, DocSnapshot } from "./backend";

/** Un jet montré à la table. Chacun écrit dans son propre document, borné aux derniers jets. */
export interface SharedRoll {
  at: number;
  who: string;
  label: string;
  dice: number[];
  diff: number;
  specialty: boolean;
}
export type RollBook = { list?: SharedRoll[] };

export const ROLLS = "rolls";
export const KEPT_ROLLS = 12;

export function shareRoll(backend: Backend, uid: string, roll: SharedRoll) {
  return backend.modifyDoc<RollBook>(`${ROLLS}/${uid}`, (book) => ({ list: [roll, ...(book?.list ?? [])].slice(0, KEPT_ROLLS) }));
}

/** Les jets de toute la table, du plus récent au plus ancien. */
export const latestRolls = (books: DocSnapshot<RollBook>[] | undefined, max: number) =>
  (books ?? [])
    .flatMap((b) => (b.data.list ?? []).map((r) => ({ ...r, key: `${b.id}-${r.at}` })))
    .sort((a, b) => b.at - a.at)
    .slice(0, max);
