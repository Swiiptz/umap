import { expect, it } from "vitest";
import { clusterPins } from "./clusterPins";

const point = (key: string, x: number) => ({ key, data: { x, y: 0.5 } });
const street = [point("A", .35), point("B", .37), point("C", .38), point("D", .41)];

it("regroupe à travers une limite de cellule sans fusionner toute la rue", () => {
  const { singles, clusters } = clusterPins(street, 1000, 500);
  expect(clusters).toHaveLength(1);
  expect(clusters[0].members).toEqual(street.slice(0, 3));
  expect(singles).toEqual(street.slice(3));
});

it("sépare au zoom et ne compte que les repères fournis", () => {
  expect(clusterPins(street, 3000, 1500).clusters).toEqual([]);
  expect(clusterPins(street.slice(0, 2), 500, 300).clusters).toEqual([]);
});

it("conserve chaque point superposé une seule fois", () => {
  const stack = Array.from({ length: 150 }, (_, i) => point(String(i), 0.25));
  const { singles, clusters } = clusterPins(stack, 1200, 600);
  expect(singles).toEqual([]);
  expect(clusters[0].members).toEqual(stack);
});

it("les pions se regroupent dès deux", () => {
  const pair = street.slice(0, 2);
  expect(clusterPins(pair, 1000, 1000).clusters).toHaveLength(0);
  expect(clusterPins(pair, 1000, 1000, 40, 2).clusters[0].members).toEqual(pair);
});
