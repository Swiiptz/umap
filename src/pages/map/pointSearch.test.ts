import { expect, it } from "vitest";
import { searchPoints } from "./pointSearch";

const grave = { data: { name: "Cimetière de Greyfriars", tags: ["Vieille-ville"] } };
const pub = { data: { name: "The Last Drop", tags: ["Greyfriars"] } };
it("combine les termes du nom et des étiquettes sans tenir compte des accents", () => {
  expect(searchPoints([grave, pub], "ville CIMETIERE")).toEqual([grave]);
  expect(searchPoints([grave, pub], "cimetiere drop")).toEqual([]);
});
it("privilégie les noms et conserve tous les points sans recherche", () => {
  const exact = { data: { name: "Greyfriars" } };
  expect(searchPoints([pub, grave, exact], "Greyfriars")).toEqual([exact, grave, pub]);
  expect(searchPoints([pub, grave], " ")).toEqual([grave, pub]);
});
