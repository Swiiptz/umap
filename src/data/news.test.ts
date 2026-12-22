import { expect, it } from "vitest";
import { isNews } from "./news";

const f = (data: object) => ({ id: "a", data });
it("signale les fiches créées ou révélées depuis la dernière lecture", () => {
  const marks = { since: 100, seen: ["b"] };
  expect(isNews(marks, "alice", f({ createdAt: 150 }))).toBe(true);
  expect(isNews(marks, "alice", f({ createdAt: 10, revealedAt: 150 }))).toBe(true);
  expect(isNews(marks, "alice", f({ createdAt: 10 }))).toBe(false);
});
it("ignore ses propres fiches, celles déjà ouvertes et la première visite", () => {
  expect(isNews({ since: 100 }, "alice", f({ createdAt: 150, createdBy: "alice" }))).toBe(false);
  expect(isNews({ since: 100, seen: ["a"] }, "alice", f({ createdAt: 150 }))).toBe(false);
  expect(isNews(null, "alice", f({ createdAt: 150 }))).toBe(false);
});
