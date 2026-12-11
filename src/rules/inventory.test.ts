import { describe, expect, it } from "vitest";
import { bonusesFor, type InventoryItem } from "./inventory";
const item: InventoryItem = { id: "test", name: "Outil", type: "équipement", quantity: 1, description: "", active: true, bonuses: [{ trait: "Artisanats", dice: 2, difficulty: -1 }], arete: 4 };
describe("bonus d'inventaire", () => {
  it("cumule seulement les bonus actifs disponibles du trait demandé", () => {
    expect(bonusesFor([item, { ...item, id: "inactif", active: false }, { ...item, id: "vide", quantity: 0 }], "Artisanats")).toEqual({ trait: "Artisanats", dice: 2, difficulty: -1 });
    expect(bonusesFor([item], "Arété").dice).toBe(0);
    expect(bonusesFor(undefined, "Force").dice).toBe(0);
    expect(bonusesFor([item, { ...item, id: "autre" }], "Artisanats").dice).toBe(4);
  });
});

import { createMockBackend } from "../data/mockBackend";
import type { Character } from "./m20";

it("remplace le tableau complet dans le document local sans perdre les autres champs", async () => {
  const backend = createMockBackend();
  const path = "characters/demo-pj-ailsa";
  const before = await backend.getDoc<Character>(path);
  await backend.setDoc(path, { inventory: [item, { ...item, id: "second" }] }, { merge: true });
  await backend.setDoc(path, { inventory: [{ ...item, quantity: 3 }] }, { merge: true });
  const after = await backend.getDoc<Character>(path);
  expect(after?.inventory).toEqual([{ ...item, quantity: 3 }]);
  expect(after?.identity).toEqual(before?.identity);
});
