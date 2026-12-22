import type { Fiche } from "./chronique";

/** Ce qu'une personne a déjà lu dans la Chronique : une date de référence, puis les fiches ouvertes depuis. */
export interface ReadMarks {
  since?: number;
  seen?: string[];
}
export const readMarksPath = (uid: string) => `users/${uid}/chronique/_lu`;

/** Une fiche apparue depuis la référence, écrite par quelqu'un d'autre et pas encore ouverte. */
export function isNews(marks: ReadMarks | null | undefined, uid: string, f: { id: string; data: Fiche }) {
  if (!marks?.since || f.data.createdBy === uid) return false;
  return Math.max(f.data.revealedAt ?? 0, f.data.createdAt ?? 0) > marks.since && !marks.seen?.includes(f.id);
}
