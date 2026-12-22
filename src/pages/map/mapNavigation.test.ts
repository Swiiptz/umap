import { expect, it } from "vitest";
import { describeRoute, recentMaps, restoreStop, routeLength, saveStop } from "./mapNavigation";
import { resizeMap } from "./mapFrame";

it("restaure une sélection et son cadrage après changement de taille", () => {
  const view = { x: -40, y: -120, s: 2 };
  const stop = saveStop(view, 640, 480, 1, "pub");
  expect(restoreStop(stop, 640, 480, 1)).toEqual(view);
  expect(restoreStop(stop, 320, 400, 0.5)).toEqual({ x: -20, y: 20, s: 1 });
});

it("conserve la destination d’un retour à 100 % pendant la rotation de l’écran", () => {
  const stop = { x: 420, y: 330, zoom: 1, key: null };
  const destination = restoreStop(stop, 375, 460, 0.25);
  const resized = resizeMap(destination, { w: 375, h: 460 }, { w: 820, h: 590 }, 0.25, 0.6);
  expect(resized).toEqual(restoreStop(stop, 820, 590, 0.6));
});

it("garde les dernières cartes distinctes sans dupliquer la carte actuelle", () => {
  expect(recentMaps(["bar", "ville", "parc", "bar", null], "ville")).toEqual(["ville", "bar", "parc"]);
  expect(recentMaps({}, "ville")).toEqual(["ville"]);
});

it("additionne les segments dans l’image, quel que soit le zoom", () => {
  expect(routeLength([{ x: 0, y: 0 }, { x: 3, y: 4 }, { x: 3, y: 9 }])).toBe(10);
  expect(routeLength([])).toBe(0);
});

it("traduit un trajet en distance et en temps de marche", () => {
  expect(describeRoute(100, 2.5)).toEqual({ distance: "250 m", walk: "3 min à pied" });
  expect(describeRoute(1000, 5)).toEqual({ distance: "5 km", walk: "1 h 00 à pied" });
  expect(describeRoute(1, .25).walk).toBe("1 min à pied");
});

it("sans échelle valable, n’invente pas de mètres", () => {
  expect(describeRoute(10)).toEqual({ distance: "10 px", walk: null });
  expect(describeRoute(10, -1).walk).toBeNull();
  expect(describeRoute(10, NaN).walk).toBeNull();
});
