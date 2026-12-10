import { describe, expect, it } from "vitest";
import { ABILITY_GROUPS, AFFILIATIONS, ARCHETYPES, ATTRIBUTES, BACKGROUNDS, ESSENCES, SECTS, SPHERES } from "./m20";
import { ruleFor } from "./wiki";

describe("wiki des règles", () => {
  it("a une entrée pour chaque trait de la fiche", () => {
    const names = [
      ...Object.values(ATTRIBUTES).flat(),
      ...ABILITY_GROUPS.flatMap((g) => [...g.primary, ...g.secondary]),
      ...SPHERES,
      ...BACKGROUNDS.map((b) => b.name),
      "Arété",
      "Volonté",
      "Quintessence",
      "Paradoxe",
      "Santé",
      ...ESSENCES,
      ...ARCHETYPES,
      ...AFFILIATIONS,
      ...Object.values(SECTS).flatMap((s) => Object.keys(s)),
    ];
    expect(names.filter((n) => !ruleFor(n))).toEqual([]);
  });

  it("décrit les cinq niveaux de chaque Sphère", () => {
    for (const s of SPHERES) expect(ruleFor(s)?.levels).toHaveLength(5);
  });
});
