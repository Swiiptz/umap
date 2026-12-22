import { expect, test } from "vitest";
import { isLive } from "./useTableMap";

test("un message reçu en séance reste valable malgré un décalage d’horloge", () => {
  expect(isLive(100_000, 400_000, false, 6000)).toBe(true);
  expect(isLive(400_000, 100_000, false, 6000)).toBe(true);
});

test("un ancien message trouvé à l’ouverture est écarté", () => {
  expect(isLive(100_000, 400_000, true, 6000)).toBe(false);
  expect(isLive(399_000, 400_000, true, 6000)).toBe(true);
});
