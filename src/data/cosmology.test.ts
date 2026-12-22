import { expect, test } from "vitest";
import { isVisible, REALMS, realmById, UNLOCK_CODES } from "./cosmology";

// Royaumes déjà enregistrés dans les campagnes, avec le parent qui les cachait avant la réorganisation.
const SAVED: Record<string, string> = {
  earth: "", highUmbra: "", horizon: "", underworld: "",
  nearDreaming: "highUmbra", farDreaming: "highUmbra", deepDreaming: "highUmbra",
  erebus: "", legendaire: "", ete: "", wolfshome: "", pangaea: "", flux: "", battleground: "", abyss: "",
  atrocity: "", aetherial: "", scar: "", cyberrealm: "", autochthonia: "",
  mercury: "", saturn: "", neptune: "", uranus: "", pluto: "", moon: "", venus: "", jupiter: "", mars: "",
  tempest: "underworld", labyrinthe: "underworld", stygie: "underworld", jade: "underworld",
  obsidienne: "underworld", ivoire: "underworld", argile: "underworld", paradoxe: "underworld",
  malfeas: "horizon", beastofwar: "horizon", defilerwyrm: "horizon", eaterofsouls: "horizon",
};

test("une campagne en cours voit exactement les mêmes royaumes qu'avant", () => {
  expect(Object.keys(SAVED)).toHaveLength(41);
  for (const [id, parent] of Object.entries(SAVED)) {
    const realm = realmById.get(id)!;
    expect(isVisible(realm, new Set([id, parent])), id).toBe(true);
    if (parent) expect(isVisible(realm, new Set([id])), id).toBe(false);
  }
});

test("les nouveaux paliers restent cachés et chaque code mène à un royaume", () => {
  const old = new Set(Object.keys(SAVED));
  expect(REALMS.filter(r => isVisible(r, old)).map(r => r.id).sort()).toEqual([...old].sort());
  for (const id of Object.values(UNLOCK_CODES)) expect(realmById.has(id), id).toBe(true);
});

test("chaque planète est dans sa couche", () => {
  const layer = (id: string) => realmById.get(id)!.strate;
  expect(["mercury", "venus", "mars", "moon", "autochthonia", "horizon"].map(layer)).toEqual(Array(6).fill("horizon"));
  expect(["jupiter", "saturn", "uranus", "neptune", "pluto", "malfeas", "paradoxe"].map(layer)).toEqual(Array(7).fill("lointaine"));
});
