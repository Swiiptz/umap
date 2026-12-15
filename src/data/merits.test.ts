import { describe, expect, it } from "vitest";
import type { Character } from "../rules/m20";
import { changeMerit } from "./merits";
import { createMockBackend } from "./mockBackend";

const item = { id: "a", name: "Langue", category: "Mental", points: 1, effect: "Latin" } as const;
const path = "characters/demo-pj-ailsa";

describe("atouts et handicaps de la fiche", () => {
  it("garde les XP et les autres entrées lors d’une modification ou d’un retrait", async () => {
    const backend = createMockBackend();
    const other = { ...item, id: "b", effect: "Grec" };
    const next = { ...item, effect: "Italien" };
    await changeMerit(backend, path, true, "merits", undefined, item);
    await changeMerit(backend, path, true, "merits", undefined, other);
    await changeMerit(backend, path, true, "merits", item, next);
    await expect(changeMerit(backend, path, true, "merits", item, null)).rejects.toThrow("changé");
    await changeMerit(backend, path, true, "merits", other, null);
    const c = await backend.getDoc<Character>(path);
    expect(c?.merits).toEqual([next]);
    expect(c?.xp).toBe(4);
    expect(c?.xpLog).toHaveLength(1);
  });

  it("revérifie les droits à la sauvegarde et ne recrée pas une fiche absente", async () => {
    const backend = createMockBackend();
    await expect(changeMerit(backend, path, false, "merits", undefined, item)).rejects.toThrow();
    await backend.setDoc(path, { meritAccess: "always" }, { merge: true });
    await changeMerit(backend, path, false, "merits", undefined, item);
    await backend.setDoc(path, { meritAccess: "gm" }, { merge: true });
    await expect(changeMerit(backend, path, false, "merits", item, null)).rejects.toThrow();
    await expect(changeMerit(backend, "npcs/absent", true, "flaws", undefined, item)).rejects.toThrow();
    expect(await backend.getDoc("npcs/absent")).toBeNull();
  });
});
