import { useCallback } from "react";
import { useBackend, useDoc } from "../data/BackendProvider";
import type { Backend } from "../data/backend";
import { npcRankBlock, NPC_TIERS } from "../rules/npcPower";
import {
  REFUND,
  affinitiesOf,
  isDoubleBackground,
  raiseBlock,
  xpCost,
  xpTotals,
  type AbilityField,
  type Character,
  type TraitKind,
  type XpEntry,
} from "../rules/m20";

/** Un trait que l'on peut monter ou baisser d'un point. */
export interface Trait {
  kind: TraitKind;
  name: string;
  /** Champ des capacités (talents, skills, knowledges). */
  field?: AbilityField;
  /** Position dans la liste des historiques. */
  index?: number;
  current: number;
  /** Plancher : 1 pour les attributs, l'Arété et la Volonté, 0 ailleurs. */
  base: number;
  max: number;
}

/** Fiche de jeu d'un nouveau PNJ : classe « Initié » sauf choix du MJ. */
export const newNpc = ({ name, ...rest }: { name: string } & Pick<Character, "npcGroup" | "npcPower" | "journalId">): Character => ({
  identity: { name }, npcGroup: "", npcPower: { tier: NPC_TIERS[1].id, limit: NPC_TIERS[1].xp }, arete: 1, willpower: 5, ...rest,
});

export const characterPath = (uid: string, npc = false) => `${npc ? "npcs" : "characters"}/${uid}`;

export function useCharacter(uid: string, npc = false) {
  const backend = useBackend();
  const path = characterPath(uid, npc);
  const data = useDoc<Character>(path);
  /** Écriture fusionnée : on passe toujours les objets imbriqués en entier (le faux Firebase fusionne à plat). */
  const save = useCallback((patch: Partial<Character>) => {
    if (!npc) return backend.setDoc<Partial<Character>>(path, patch, { merge: true });
    // Une sauvegarde tardive, notamment des notes, ne doit pas recréer un PNJ supprimé.
    return backend.modifyDoc<Character>(path, current => {
      if (!current) throw new Error("PNJ introuvable.");
      return patch;
    });
  }, [backend, path, npc]);
  const saveNpcRank = (trait: Trait, value: number) => updateNpcRank(backend, uid, trait, value);
  return { data, save, path, saveNpcRank };
}

export class NpcRankError extends Error {}

/** Recalculer le prix et appliquer la modification dans la même transaction, y compris
 * si un autre onglet a entre-temps dépensé des points sur une autre caractéristique. */
export function updateNpcRank(backend: Backend, uid: string, t: Trait, value: number) {
  return backend.modifyDoc<Character>(characterPath(uid, true), c => {
    if (!c) throw new NpcRankError("PNJ introuvable.");
    if (t.kind === "background" && c.backgrounds?.[t.index!]?.name !== t.name) {
      throw new NpcRankError("La liste des historiques a changé. Vérifie la fiche.");
    }
    if (t.kind === "sphere" && value > (c.arete ?? 1)) {
      throw new NpcRankError("Cette Sphère dépasserait l’Arété.");
    }
    const from = currentRank(c, t);
    if (from !== t.current) throw new NpcRankError("Ce rang a changé. Vérifie sa valeur avant de réessayer.");
    const reason = npcRankBlock(c, t.kind, t.name, from, value);
    if (reason) throw new NpcRankError(reason);
    return traitPatch(c, t, value);
  });
}

function currentRank(c: Character, t: Trait) {
  switch (t.kind) {
    case "attribute": return c.attributes?.[t.name] ?? 1;
    case "ability": return c[t.field!]?.[t.name] ?? 0;
    case "sphere": return c.spheres?.[t.name] ?? 0;
    case "arete": return c.arete ?? 1;
    case "willpower": return c.willpower ?? 5;
    case "background": return c.backgrounds?.[t.index!]?.rating ?? 0;
  }
}

/** Valeur à écrire pour fixer un trait à `value`. */
export function traitPatch(c: Character, t: Trait, value: number): Partial<Character> {
  switch (t.kind) {
    case "attribute":
      return { attributes: { ...c.attributes, [t.name]: value } };
    case "ability":
      return { [t.field!]: { ...c[t.field!], [t.name]: value } };
    case "sphere":
      return { spheres: { ...c.spheres, [t.name]: value } };
    case "arete":
      return { arete: value };
    case "willpower":
      return { willpower: value };
    case "background": {
      const list = [...(c.backgrounds ?? [])];
      list[t.index!] = { ...list[t.index!], rating: value };
      return { backgrounds: list };
    }
  }
}

export function costOf(c: Character, t: Trait, from: number) {
  return xpCost(t.kind, from, {
    affinity: t.kind === "sphere" && c.identity?.affinitySphere === t.name,
    double: t.kind === "background" && isDoubleBackground(t.name),
  });
}

export function blockOf(c: Character, t: Trait): string | null {
  if (t.current >= t.max) return `Maximum atteint (${t.max}).`;
  return raiseBlock(c, t.kind, t.name, t.current);
}

/** Achat d'un point en campagne : journal, solde, trait. `free` = ajustement du MJ sans XP. */
export function purchasePatch(c: Character, t: Trait, justification: string, free: boolean): Partial<Character> {
  const cost = costOf(c, t, t.current);
  const next = t.current + 1;
  const { available } = xpTotals(c);
  const entry: XpEntry = {
    delta: free ? 0 : -cost,
    note: justification.trim() || "Sans justification",
    at: Date.now(),
    trait: `${t.name} ${t.current} → ${next}`,
    ...(free ? { category: "Ajustement MJ" } : {}),
  };
  return { ...traitPatch(c, t, next), xpLog: [...(c.xpLog ?? []), entry], xp: free ? available : available - cost };
}

/** Le MJ baisse un trait en campagne : le point est remboursé. */
export function refundPatch(c: Character, t: Trait): Partial<Character> {
  const prev = t.current - 1;
  const refund = costOf(c, t, prev);
  const { available } = xpTotals(c);
  const entry: XpEntry = { delta: refund, note: "Point retiré par le MJ", at: Date.now(), trait: `${t.name} ${t.current} → ${prev}`, category: REFUND };
  return { ...traitPatch(c, t, prev), xpLog: [...(c.xpLog ?? []), entry], xp: available + refund };
}

/** Sphères d'affinité possibles pour la secte du personnage. */
export const affinityChoices = (c: Character) => affinitiesOf(c.identity?.affiliation, c.identity?.faction);
