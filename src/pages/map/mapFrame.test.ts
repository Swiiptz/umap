import { expect, it } from "vitest";
import { fitMap, resizeMap, revealSelection, openingFrame } from "./mapFrame";

it("laisse les commandes hors du plan sur un écran étroit", () => {
  const frame = fitMap({ w: 375, h: 450 }, { w: 800, h: 1400 }, true);
  expect(frame.y).toBeGreaterThanOrEqual(60);
  expect(frame.y + 1400 * frame.s).toBeLessThanOrEqual(386);
});

it("garde le même lieu et le même zoom relatif en refermant le carnet", () => {
  const before = { w: 600, h: 700 }, after = { w: 950, h: 700 };
  const start = { x: -210, y: 30, s: 2 };
  const end = resizeMap(start, before, after, 0.5, 0.75);
  expect(end.s).toBe(3);
  expect((after.w / 2 - end.x) / end.s).toBe(255);
  expect(resizeMap(end, after, before, 0.75, 0.5)).toEqual(start);
});

it("garde le repère visible quand le carnet réduit la hauteur disponible", () => {
  const box = { w: 390, h: 320 };
  const view = { x: -40, y: -70, s: 2 };
  expect(revealSelection(view, box, {x: 90, y: 120})).toBe(view);
  expect(revealSelection(view, box, {x: 90, y: 180})).toEqual({ x: 15, y: -200, s: 2 });
});


it("ouvre un téléphone sur une carte qui remplit la hauteur, sans dézoomer sous la vue d’ensemble", () => {
  const image = { w: 1448, h: 1086 };
  const tall = openingFrame({ w: 375, h: 650 }, image);
  expect(tall.s * image.h).toBeCloseTo(650);
  expect(tall.x + image.w * tall.s / 2).toBeCloseTo(187.5);
  const flat = openingFrame({ w: 375, h: 200 }, image);
  expect(flat.s).toBeGreaterThanOrEqual(fitMap({ w: 375, h: 200 }, image, true).s);
});
