import { expect, it } from "vitest";
import { readPreference } from "./usePreference";

it("reprend un réglage valide et écarte les valeurs incohérentes", () => {
  expect(readPreference("400", 336, [300, 520])).toBe(400);
  expect(readPreference("9000", 336, [300, 520])).toBe(336);
  expect(readPreference("true", 336, [300, 520])).toBe(336);
  expect(readPreference("false", true)).toBe(false);
  expect(readPreference("{", true)).toBe(true);
  expect(readPreference(null, true)).toBe(true);
});
