import { useMemo } from "react";
import { useSession } from "../../auth/SessionProvider";
import { GM_UID } from "../../config";
import type { DocSnapshot } from "../../data/backend";
import { useDoc } from "../../data/BackendProvider";
import { chroniquePaths, ficheBody, ficheTitle, ficheVisible, kindOf, refsIn, type DocType, type Fiche, type FicheKind, type Ref, type RefType } from "../../data/chronique";
import { paths, pionColor, type Pion } from "../../data/places";
import { useCollection, useMaps } from "../../data/usePlaces";
import type { RuneName } from "../../ui/runes";

/** Ce qu'on peut citer avec @ : libellé, famille (« PNJ », « Lieu »…), sa couleur et sa rune. */
export interface Candidate {
  ref: Ref;
  label: string;
  hint: string;
  number?: number;
  tone: string;
  rune?: RuneName;
}

/** Ce qu'une mention devient à l'affichage : un lien, ou un simple texte si la cible est cachée à ce lecteur. */
export interface Resolved {
  label: string;
  to?: string;
  tone: string;
  rune: RuneName;
}

/** Rune et couleur de Sphère de chaque famille : un accent, jamais un aplat. */
export const KIND_LOOK: Record<FicheKind | "lieu" | "pj" | "table", { rune: RuneName; tone: string; hint: string }> = {
  seance: { rune: "carnet", tone: "var(--s-temps)", hint: "Séance" },
  evenement: { rune: "jalon", tone: "var(--s-entropie)", hint: "Événement" },
  pnj: { rune: "visage", tone: "var(--s-esprit)", hint: "PNJ" },
  faction: { rune: "banniere", tone: "var(--s-forces)", hint: "Faction" },
  document: { rune: "missive", tone: "var(--s-correspondance)", hint: "Document" },
  codex: { rune: "grimoire", tone: "var(--s-prime)", hint: "Codex" },
  lieu: { rune: "matiere", tone: "var(--s-matiere)", hint: "Lieu" },
  pj: { rune: "psyche", tone: "var(--s-psyche)", hint: "Personnage" },
  table: { rune: "assemblee", tone: "var(--s-vie)", hint: "Notes de la table" },
};

export const DOC_RUNES: Record<DocType, RuneName> = {
  lettre: "missive",
  photo: "cliche",
  presse: "gazette",
  grimoire: "grimoire",
  rapport: "rapport",
  autre: "piece",
};

export type FicheDoc = DocSnapshot<Fiche>;
export const ficheLink = (f: { id: string; data: Fiche }) => `/chronique/${kindOf(f.data)}/${f.id}`;

/**
 * Tout ce que la Chronique sait relier : fiches, lieux, personnages joueurs,
 * filtrés selon ce que le lecteur a le droit de voir.
 */
export function useChronique() {
  const { user, role } = useSession();
  const isMj = role === "mj";
  const all = useCollection<Fiche>(chroniquePaths.fiches);
  const { maps } = useMaps();
  // les noms des PJ : le MJ lit toutes les fiches, un joueur la sienne et les pions de la table
  const characters = useCollection<{ identity?: { name?: string } }>(isMj ? "characters" : null);
  const mine = useDoc<{ identity?: { name?: string } }>(isMj ? null : `characters/${user.uid}`);
  const pions = useCollection<Pion>(paths.pions);

  return useMemo(() => {
    const fiches = (all ?? []).filter((f) => ficheVisible(f.data, isMj, user.uid));
    const byId = new Map(fiches.map((f) => [f.id, f]));
    /** Codex encore scellé pour ce joueur : on montre qu'il existe, pas ce qu'il dit. */
    const sealed = isMj ? [] : (all ?? []).filter((f) => kindOf(f.data) === "codex" && !ficheVisible(f.data, false, user.uid));

    const pionOf = new Map((pions ?? []).filter((p) => !p.data.npc).map((p) => [p.id, p.data]));
    const names = new Map<string, string>();
    for (const [id, p] of pionOf) names.set(id, p.name);
    for (const c of characters ?? []) if (c.data.identity?.name) names.set(c.id, c.data.identity.name);
    if (mine?.identity?.name) names.set(user.uid, mine.identity.name);
    const pcs = [...names].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, "fr"));

    /** Encre de chacun : rien pour le MJ (ivoire de la page), la couleur du pion pour un joueur. */
    const colorOf = (uid: string): string | null => (uid === GM_UID ? null : (pionOf.get(uid)?.color ?? pionColor(uid)));
    const me = {
      uid: user.uid,
      name: isMj ? "MJ" : (names.get(user.uid) ?? user.email.split("@")[0]),
      color: colorOf(user.uid) ?? "#d8c79c",
    };

    const resolve = (ref: Ref, label: string): Resolved => {
      if (ref.type === "f") {
        const f = byId.get(ref.id);
        const look = f ? KIND_LOOK[kindOf(f.data)] : KIND_LOOK.codex;
        return f ? { label: ficheTitle(f.data), to: ficheLink(f), tone: look.tone, rune: look.rune } : { label, tone: look.tone, rune: look.rune };
      }
      if (ref.type === "lieu") {
        const m = maps.find((x) => x.key === ref.id);
        return { label: m?.name ?? label, to: m ? `/lieux/${m.key}` : undefined, tone: KIND_LOOK.lieu.tone, rune: KIND_LOOK.lieu.rune };
      }
      const to = isMj ? `/personnages/${ref.id}` : ref.id === user.uid ? "/personnages" : undefined;
      return { label: names.get(ref.id) ?? label, to, tone: KIND_LOOK.pj.tone, rune: KIND_LOOK.pj.rune };
    };

    const candidates: Candidate[] = [
      ...fiches.map((f) => ({ ref: { type: "f" as RefType, id: f.id }, label: ficheTitle(f.data), number:f.data.number, ...KIND_LOOK[kindOf(f.data)] })),
      ...maps.map((m) => ({ ref: { type: "lieu" as RefType, id: m.key }, label: m.name, ...KIND_LOOK.lieu })),
      ...pcs.map((p) => ({ ref: { type: "pj" as RefType, id: p.id }, label: p.name, ...KIND_LOOK.pj })),
    ];

    const refsOf = new Map(fiches.map((f) => [f.id, refsIn(ficheBody(f.data)).map((r) => `${r.type}:${r.id}`)]));
    /** Les fiches dont le texte cite `ref`. */
    const citedBy = (ref: Ref): FicheDoc[] => {
      const key = `${ref.type}:${ref.id}`;
      return fiches.filter((f) => !(ref.type === "f" && f.id === ref.id) && refsOf.get(f.id)!.includes(key));
    };

    return { loaded: all !== undefined, fiches, byId, sealed, pcs, me, colorOf, resolve, candidates, citedBy, isMj, uid: user.uid };
  }, [all, maps, characters, mine, pions, isMj, user.uid, user.email]);
}

export type Index = ReturnType<typeof useChronique>;
