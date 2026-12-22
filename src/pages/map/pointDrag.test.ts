import { expect, it } from "vitest";
import { dragPosition } from "./pointDrag";

const origin = { x: 0.4, y: 0.7 };
const grip = { x: 0.41, y: 0.65 };

it("conserve le décalage entre le curseur et la pointe du repère", () => {
  expect(dragPosition(origin, grip, grip)).toEqual(origin);
  const result = dragPosition(origin, grip, { x: 0.51, y: 0.45 });
  expect(result.x).toBeCloseTo(0.5);
  expect(result.y).toBeCloseTo(0.5);
});

it("limite le point aux bords sans modifier sa position initiale", () => {
  expect(dragPosition(origin, grip, { x: -1, y: 1.1 })).toEqual({ x: 0, y: 1 });
  expect(origin).toEqual({ x: 0.4, y: 0.7 });
});
