import { describe, expect, it } from "vitest";
import { creationBudget, playerCanEditMerits, xpFloor, type Character } from "./m20";

const base: Character = {
  identity: { affinitySphere: "Forces" },
  attributes: { Force: 3, Dextérité: 3, Vigueur: 4, Charisme: 3, Manipulation: 2, Apparence: 3, Perception: 2, Intelligence: 2, Astuce: 2 },
  talents: { Vigilance: 3, Intuition: 3, Expression: 3, Empathie: 3, Athlétisme: 1 },
  skills: { Furtivité: 3, Méditation: 3, Recherche: 3 },
  knowledges: { Occultisme: 3, Cosmologie: 2 },
  backgrounds: [{ name: "Avatar/Génie", rating: 3 }, { name: "Mentor", rating: 4 }],
  spheres: { Forces: 1, Prime: 1, Correspondance: 1, Vie: 1, Esprit: 1, Matière: 1 },
  arete: 1, willpower: 5, quintessence: 3,
  focus: { paradigm:"Le monde est un récit", practice:"Divination", instruments: ["a", "b", "c", "d", "e", "f", "g"] },
};
const bonusOf = (c: Character) => creationBudget(c).bonusUsed;

describe("budget de création", () => {
  it("contrôle le paradigme, la pratique et les doublons parmi les instruments", () => {
    const b=creationBudget({...base,focus:{practice:" ",instruments:["a"," A ","b","c","d","e","f",""]}});
    expect(b.issues.join(" ")).toMatch(/paradigme.*pratique.*7 instruments/);
  });
  it("une fiche exactement dans les budgets ne coûte aucun bonus et n'a aucun problème", () => {
    const b = creationBudget(base);
    expect(b.bonusUsed).toBe(0);
    expect(b.issues).toEqual([]);
    expect(b.lines.filter((l) => l.budget).map((l) => [l.used, l.budget])).toEqual([[7, 7], [5, 5], [3, 3], [13, 13], [9, 9], [5, 5], [7, 7], [6, 6]]);
  });

  it("classe les groupes pour minimiser le bonus", () => {
    // Le Mental devient le groupe le plus dépensé : il prend le budget de 7.
    const c = { ...base, attributes: { ...base.attributes, Force: 1, Dextérité: 1, Vigueur: 2, Perception: 4, Intelligence: 3, Astuce: 3 } };
    expect(bonusOf(c)).toBe(0);
  });

  it("applique le barème des bonus", () => {
    expect(bonusOf({ ...base, attributes: { ...base.attributes, Astuce: 3 } })).toBe(5);
    expect(bonusOf({ ...base, talents: { ...base.talents, Vigilance: 4 } })).toBe(2);
    expect(bonusOf({ ...base, spheres: { ...base.spheres, Temps: 1 } })).toBe(7);
    expect(bonusOf({ ...base, arete: 3 })).toBe(8);
    expect(bonusOf({ ...base, willpower: 7 })).toBe(2);
    expect(bonusOf({ ...base, quintessence: 8 })).toBe(2);
    expect(bonusOf({ ...base, backgrounds: [...base.backgrounds!, { name: "Ressources", rating: 2 }] })).toBe(2);
  });

  it("dépense les atouts et ne crédite les handicaps qu’à hauteur de 7 points", () => {
    const item = { id: "a", name: "Sens aiguisés", points: 3, category: "Physique", effect: "" } as const;
    const flaw = { ...item, id: "b", name: "Ennemi", points: 5 };
    const c = { ...base, merits: [item], flaws: [flaw, { ...flaw, id: "c", category: "Génétique" as const }] };
    expect(creationBudget(c)).toMatchObject({ bonusUsed: 3, bonusBudget: 20, issues: [] });
    const over = creationBudget({ ...c, flaws: [flaw, { ...flaw, id: "d" }] });
    expect(over.bonusBudget).toBe(22);
    expect(over.issues).toEqual([expect.stringContaining("Handicaps")]);
    expect(creationBudget({ ...c, merits: [{ ...item, points: 21 }] }).issues.join()).toContain("21 dépensés sur 20");
  });

  it("applique l’autorisation du MJ à la création et en campagne", () => {
    expect(playerCanEditMerits({ creationMode: true })).toBe(true);
    expect(playerCanEditMerits({})).toBe(false);
    expect(playerCanEditMerits({ creationMode: true, meritAccess: "gm" })).toBe(false);
    expect(playerCanEditMerits({ meritAccess: "always" })).toBe(true);
  });

  it("signale les règles de création non respectées", () => {
    const issues = creationBudget({ ...base, arete: 4, willpower: 10, backgrounds: [{ name: "Mentor", rating: 7 }], spheres: { Prime: 5 }, focus: {} }).issues.join(" ");
    for (const part of ["Avatar", "Arété", "dépasse", "Forces", "instruments", "bonus"]) expect(issues).toContain(part);
  });
});

describe("plancher des achats en XP", () => {
  const log = (trait: string, delta: number, category?: string) => ({ trait, delta, note: "", at: 0, category });
  it("retient le niveau acheté, ignore les autres traits, suit les remboursements", () => {
    const c: Character = { xpLog: [log("Forces 2 → 3", -16), log("Force 1 → 2", -4), log("Arts martiaux 0 → 1", -3)] };
    expect(xpFloor(c, "Forces")).toBe(3);
    expect(xpFloor(c, "Force")).toBe(2);
    expect(xpFloor(c, "Arts martiaux")).toBe(1);
    expect(xpFloor(c, "Vie")).toBe(0);
    expect(xpFloor({ xpLog: [...c.xpLog!, log("Forces 3 → 2", 16, "Remboursement")] }, "Forces")).toBe(2);
  });
});
