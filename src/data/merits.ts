import { playerCanEditMerits, type Character } from "../rules/m20";
import type { MeritField, MeritOrFlaw } from "../rules/merits";
import type { Backend } from "./backend";

/** Le MJ et le joueur peuvent travailler sur la même liste au cours d'une séance. */
export function changeMerit(
  backend: Backend, path: string, isMj: boolean, field: MeritField,
  before: MeritOrFlaw | undefined, after: MeritOrFlaw | null,
) {
  return backend.modifyDoc<Character>(path, c => {
    if (!c || (!isMj && !playerCanEditMerits(c))) throw new Error("Cette fiche n’est plus modifiable.");
    const list = c[field] ?? [];
    if (after && (!after.name.trim() || !Number.isSafeInteger(after.points) ||
      (field === "flaws" && after.category === "Génétique" ? after.points !== 0 : after.points < 1))) {
      throw new Error("Vérifie le nom et les points.");
    }
    if (!before) {
      if (!after || list.some(item => item.id === after.id)) throw new Error("Ajout impossible.");
      return { [field]: [...list, after] };
    }
    const entry = list.find(item => item.id === before.id);
    if (!entry || entry.name !== before.name || entry.effect !== before.effect ||
      entry.category !== before.category || entry.points !== before.points) {
      throw new Error("Cette entrée a changé. Ferme la fenêtre et vérifie la fiche avant de réessayer.");
    }
    return { [field]: after
      ? list.map(item => item.id === before.id ? { ...after, id: before.id } : item)
      : list.filter(item => item.id !== before.id) };
  });
}
