import { expect, it } from "vitest";
import { createMockBackend } from "./mockBackend";
import { KEPT_ROLLS, latestRolls, ROLLS, shareRoll, type RollBook } from "./rolls";

const roll = (at: number, who = "Ailsa") => ({ at, who, label: "", dice: [7], diff: 6, specialty: false });

it("mêle les jets de la table et n'en garde qu'un nombre borné par joueur", async () => {
  const db = createMockBackend(true);
  for (let i = 1; i <= KEPT_ROLLS + 3; i++) await shareRoll(db, "alice", roll(i));
  await shareRoll(db, "bob", roll(10.5, "Callum"));
  const books = await db.listCollection<RollBook>(ROLLS);
  expect(books.find((b) => b.id === "alice")!.data.list).toHaveLength(KEPT_ROLLS);
  const recent = latestRolls(books, 6);
  expect(recent.map((r) => r.at)).toEqual([15, 14, 13, 12, 11, 10.5]);
  expect(recent[5].who).toBe("Callum");
});
