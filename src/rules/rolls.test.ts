import { describe, expect, it } from "vitest";
import type { Character } from "./m20";
import { ARETE, openFavorite, poolOf, rollLabel, sameFavorite, toFavorite, WILLPOWER, type RollSetup } from "./rolls";

const c: Character = { arete: 4, willpower: 3, attributes: { Perception: 4 }, knowledges: { "Énigmes": 2 } };
const setup = (p: Partial<RollSetup> = {}): RollSetup => ({ attribute: "Perception", ability: "Énigmes", pool: 6, diff: 6, specialty: false, ...p });

describe("préparer un jet", () => {
  it("additionne l'attribut et la capacité", () => {
    expect(poolOf(c, "Perception", "Énigmes")).toBe(6);
    expect(poolOf(c, "Force", "")).toBe(1);
    expect(poolOf(c, "", "Énigmes")).toBe(2);
    expect(poolOf(c, "", "")).toBeNull();
  });
  it("borne l'Arété par la Volonté", () => {
    expect(poolOf(c, ARETE, "")).toBe(3);
    expect(poolOf(c, WILLPOWER, "")).toBe(3);
  });
  it("nomme les favoris et les met à jour avec la fiche", () => {
    const f = toFavorite(setup());
    expect(rollLabel(f)).toBe("Perception + Énigmes");
    const later = openFavorite({ ...c, attributes: { Perception: 5 } }, f);
    expect(later.pool).toBe(7);
    expect(sameFavorite(f, later)).toBe(true);
    expect(sameFavorite(f, setup({ diff: 7 }))).toBe(false);
  });
  it("garde les anciens favoris sans trait", () => {
    const old = { pool: 5, diff: 7, specialty: true };
    expect(openFavorite(c, old)).toEqual({ ...old, attribute: "", ability: "" });
    expect(toFavorite(openFavorite(c, old))).toEqual(old);
    expect(sameFavorite(old, { ...old, pool: 6, attribute: "", ability: "" })).toBe(false);
  });
});
