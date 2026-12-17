import { ficheBody, refKey, refsIn, type Fiche, type Ref } from "./chronique";

export type Theory = {
  id: string;
  from: string;
  to: string;
  text: string;
  status: "open" | "confirmed" | "rejected";
};
export type Notebook = { theories?: Theory[] };
export type Connection = { documented: boolean; reasons: string[]; mentions?: string; theory?: Theory };

/** Un seul lien par paire, quel que soit le sens de la mention. */
export function connectEvidence(
  candidates: {ref: Ref}[],
  fiches: {id: string; data: Fiche}[],
  theories: Theory[],
) {
  const graph = new Map(candidates.map(c => [refKey(c.ref), new Map<string, Connection>()]));
  function connect(a: string, b: string, reason: string | Theory) {
    const left = graph.get(a), right = graph.get(b);
    if (!left || !right || a === b) return;
    const edge: Connection = left.get(b) ?? {documented:false,reasons:[]};
    if (typeof reason === "string") {
      edge.documented = true;
      if (!edge.reasons.includes(reason)) edge.reasons.push(reason);
    } else edge.theory = reason;
    left.set(b,edge);
    right.set(a,edge);
  }
  for (const {id,data} of fiches) {
    const key = "f:"+id;
    for (const ref of refsIn(ficheBody(data))) {
      const other = refKey(ref);
      connect(key,other,"Mention dans le texte");
      const edge = graph.get(key)?.get(other);
      if (edge) edge.mentions = edge.mentions && edge.mentions !== key ? "both" : key;
    }
    if (data.faction) connect(key,"f:"+data.faction,"Appartenance à la faction");
    if (data.seance) connect(key,"f:"+data.seance,"Rattachement à la séance");
    for (const uid of data.present ?? []) connect(key,"pj:"+uid,"Présence à la séance");
  }
  for (const theory of theories) connect(theory.from,theory.to,theory);
  return graph;
}

/** Une piste personnelle ne doit pas servir de preuve pour en suggérer une autre. */
export function linkSuggestions(graph: ReturnType<typeof connectEvidence>, centre: string) {
  const neighbours = graph.get(centre)!;
  const shared = new Map<string, number>();
  for (const [via,edge] of neighbours) {
    if (!edge.documented) continue;
    for (const [key,other] of graph.get(via)!) {
      if (key !== centre && other.documented && !neighbours.has(key)) {
        shared.set(key,(shared.get(key) ?? 0)+1);
      }
    }
  }
  return shared;
}

/** Les transactions concurrentes doivent conserver les autres pistes. */
export function saveTheory(previous: Theory[], next: Theory) {
  const text = next.text.trim();
  if (!text || next.from === next.to) throw new Error("Choisis deux éléments distincts et écris une hypothèse.");
  if (previous.some(t => t.id !== next.id &&
    ((t.from === next.from && t.to === next.to) || (t.from === next.to && t.to === next.from)))) {
    throw new Error("Une hypothèse existe déjà pour ce lien. Ouvre-la pour la modifier.");
  }
  return [{...next,text}, ...previous.filter(t => t.id !== next.id)];
}
