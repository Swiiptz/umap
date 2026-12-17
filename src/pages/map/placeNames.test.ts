import { expect, it } from "vitest";
import { placeNames } from "./placeNames";

const point = { x: 100, y: 100, width: 150, height: 24, radius: 12, selected: false, pawn: false };

it("place Greyfriars sous son repère pour dégager le Last Drop", () => {
  const [grey, pub] = placeNames([point, { ...point, x: 42, y: 74 }]);
  expect(grey.dy).toBeGreaterThan(0);
  expect(pub.dy).toBeLessThan(0);
  expect(grey.quiet || pub.quiet).toBe(false);
});

it("donne la priorité au point sélectionné dans un groupe dense", () => {
  const names = placeNames([point, point, point, point, { ...point, selected: true }]);
  expect(names[4].dy).toBeLessThan(0);
  expect(names.filter(name => name.quiet)).toHaveLength(1);
});
