import { describe, it, expect } from "vitest";
import { npcBudget, npcRankBlock, npcRankCost } from "./npcPower";
import type { Character } from "./m20";

describe("classes de puissance des PNJ", () => {
  const c: Character = {
    npcPower: { tier: "initie", limit: 100 }, attributes: { Force: 3 }, talents: { Intuition: 2 },
    skills: { Furtivité: 1 }, knowledges: { Médecine: 1 }, arete: 2, willpower: 6,
    backgrounds: [{ name: "Sanctum/Laboratoire", rating: 1 }],
    identity: { affinitySphere: "Temps" }, spheres: { Temps: 2, Vie: 2 },
  };
  it("additionne les rangs réels, applique l'affinité et les historiques doubles", () => {
    expect(npcBudget({})).toMatchObject({ spent: 0, remaining: null });
    expect(npcBudget(c).lines.map(l => l.value)).toEqual([12, 11, 6, 35, 8, 5]);
    expect(npcBudget(c).remaining).toBe(23);
    expect(npcRankCost("willpower", "Volonté", 2)).toBe(0);
    expect(npcRankCost("background", "Mentor", 3)).toBe(12);
  });
  it("contrôle le prix des sauts de rang et rend le coût exact en redescendant", () => {
    expect(npcRankBlock(c, "attribute", "Force", 3, 5)).toContain("manque 5 XP");
    expect(npcRankBlock(c, "attribute", "Force", 3, 4)).toBeNull();
    expect(npcBudget({ ...c, attributes: { Force: 2 } }).remaining).toBe(31);
    expect(npcRankBlock(c, "arete", "Arété", 2, 1)).toContain("Sphères");
  });
  it("conserve les traits si le MJ abaisse le budget, et autorise les corrections", () => {
    const over: Character = { ...c, npcPower: { tier: "figurant", limit: 40 } };
    expect(npcBudget(over).remaining).toBe(-37);
    expect(npcRankBlock(over, "sphere", "Temps", 2, 1)).toBeNull();
    expect(npcRankBlock(over, "ability", "Art", 0, 1)).not.toBeNull();
    expect(npcRankBlock({ ...c, npcPower: null }, "attribute", "Force", 3, 5)).toBeNull();
  });
});
