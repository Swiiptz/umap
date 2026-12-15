import { describe, expect, it } from "vitest";
import { createMockBackend } from "../data/mockBackend";
import type { Character } from "../rules/m20";
import { npcBudget } from "../rules/npcPower";
import { characterPath, updateNpcRank, type Trait } from "./useCharacter";

describe("dépenses sur une fiche PNJ partagée", () => {
  const uid = "test-rangs";
  const path = characterPath(uid, true);
  const attr = (name: string): Trait => ({ kind: "attribute", name, base: 1, current: 1, max: 5 });

  it("contrôle le budget sur la dernière version de la fiche en conservant les autres achats", async () => {
    const backend = createMockBackend();
    await backend.setDoc(path, { npcPower: { tier: "figurant", limit: 8 } });
    const results = await Promise.allSettled(["Force", "Dextérité", "Vigueur"].map(name =>
      updateNpcRank(backend, uid, attr(name), 2)));
    expect(results.map(r => r.status)).toEqual(["fulfilled", "fulfilled", "rejected"]);
    const updated = await backend.getDoc<Character>(path);
    expect(updated?.attributes).toEqual({ Force: 2, Dextérité: 2 });
    expect(npcBudget(updated!).remaining).toBe(0);
    await expect(updateNpcRank(backend, uid, attr("Force"), 3)).rejects.toThrow("changé");
  });

  it("respecte la dernière Arété et ne rétablit pas un PNJ supprimé", async () => {
    const backend = createMockBackend();
    await backend.setDoc(path, { arete: 1 });
    const temps: Trait = { kind: "sphere", name: "Temps", base: 0, current: 0, max: 5 };
    await expect(updateNpcRank(backend, uid, temps, 2)).rejects.toThrow("Arété");
    await backend.deleteDoc(path);
    await expect(updateNpcRank(backend, uid, temps, 1)).rejects.toThrow("introuvable");
    expect(await backend.getDoc(path)).toBeNull();
  });
});
