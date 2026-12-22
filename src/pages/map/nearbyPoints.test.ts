import { expect, it } from "vitest";
import { nearbyPoints } from "./nearbyPoints";

const make = (key: string, x: number, y: number) => ({ key, data: { name: key, x, y } });
const pin = make("A", 0.5, 0.5);
const same = make("B", 0.5, 0.5);
const east = make("C", 0.54, 0.5);
const south = make("D", 0.5, 0.55);
const points = [east, same, pin, south];

it("classe les points visibles par distance en pixels et garde les superpositions exactes", () => {
  expect(nearbyPoints(points, pin, 1000, 500, 44)).toEqual([same, south, east]);
  expect(nearbyPoints(points, pin, 2000, 1000, 44)).toEqual([same]);
});

it("ne réintroduit aucun point exclu de la carte", () => {
  expect(nearbyPoints([pin, east], pin, 1000, 500, 44)).toEqual([east]);
});
