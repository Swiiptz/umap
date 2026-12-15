import { describe, expect, it } from "vitest";
import {
  addDamage,
  affinitiesOf,
  attributeSpend,
  backgroundSpend,
  healDamage,
  raiseBlock,
  readHealth,
  woundPenalty,
  xpCost,
  xpTotals,
  type Damage,
} from "./m20";

const empty: Damage[] = ["", "", "", "", "", "", ""];

describe("coûts en XP (p. 253, 336)", () => {
  it("suit le barème", () => {
    expect(xpCost("attribute", 2)).toBe(8);
    expect(xpCost("ability", 0)).toBe(3);
    expect(xpCost("ability", 3)).toBe(6);
    expect(xpCost("sphere", 0)).toBe(10);
    expect(xpCost("sphere", 2, { affinity: true })).toBe(14);
    expect(xpCost("sphere", 2)).toBe(16);
    expect(xpCost("arete", 3)).toBe(24);
    expect(xpCost("willpower", 6)).toBe(6);
    expect(xpCost("background", 2)).toBe(6);
    expect(xpCost("background", 2, { double: true })).toBe(12);
  });
});

describe("plafonds", () => {
  it("bloque une Sphère au-dessus de l'Arété", () => {
    expect(raiseBlock({ arete: 2 }, "sphere", "Forces", 2)).toMatch(/Arété/);
    expect(raiseBlock({ arete: 2 }, "sphere", "Forces", 1)).toBeNull();
    expect(raiseBlock({}, "attribute", "Force", 5)).toMatch(/Maximum/);
  });
});

describe("santé (p. 406)", () => {
  it("range les dégâts du plus grave au plus léger", () => {
    let h = addDamage(empty, "contondant");
    h = addDamage(h, "aggrave");
    h = addDamage(h, "letal");
    expect(h.slice(0, 3)).toEqual(["aggrave", "letal", "contondant"]);
    expect(woundPenalty(h)).toBe(-1);
    expect(healDamage(h).filter(Boolean)).toEqual(["aggrave", "letal"]);
  });
  it("lit l'ancienne fiche à cases cochées", () => {
    expect(readHealth([true, true, false])).toEqual(["contondant", "contondant", "", "", "", "", ""]);
    expect(woundPenalty(empty)).toBe(0);
  });
});

describe("création", () => {
  it("compte les attributs au-dessus de 1", () => {
    const spend = attributeSpend({ attributes: { Force: 3, Dextérité: 2, Vigueur: 1, Perception: 4 } });
    expect(spend).toEqual({ Physique: 3, Social: 0, Mental: 3 });
  });
  it("double les historiques marqués $", () => {
    expect(backgroundSpend({ backgrounds: [{ name: "Avatar/Génie", rating: 2 }, { name: "Sanctum/Laboratoire", rating: 2 }] })).toBe(6);
  });
  it("donne les affinités de la secte", () => {
    expect(affinitiesOf()).toHaveLength(9);
    expect(affinitiesOf("Traditions", "")).toHaveLength(9);
    expect(affinitiesOf("Union Technocratique", "  ")).toHaveLength(9);
    expect(affinitiesOf("Traditions", "Ordre d'Hermès")).toEqual(["Forces"]);
    expect(affinitiesOf("Disparates", "Orphelins")).toHaveLength(9);
    expect(affinitiesOf("Traditions", "Inconnue")).toEqual([]);
  });
});

describe("jauge d'XP", () => {
  it("sépare gagné, dépensé et disponible", () => {
    const t = xpTotals({ xpLog: [{ delta: 5, note: "", at: 0 }, { delta: 3, note: "", at: 1 }, { delta: -6, note: "", at: 2 }] });
    expect(t).toEqual({ earned: 8, spent: 6, available: 2 });
  });
  it("déduit les remboursements de la dépense", () => {
    const t = xpTotals({ xpLog: [{ delta: 10, note: "", at: 0 }, { delta: -8, note: "", at: 1 }, { delta: 8, note: "", at: 2, category: "Remboursement" }] });
    expect(t).toEqual({ earned: 10, spent: 0, available: 10 });
  });
  it("garde l'ancien champ xp quand le journal est incomplet", () => {
    expect(xpTotals({ xp: 4, xpLog: [] })).toEqual({ earned: 4, spent: 0, available: 4 });
  });
});
