import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { FACES, layout, REST_HEIGHT, restingRotation, VERTICES } from "./d10";

describe("d10", () => {
  it("porte les dix valeurs sur des faces planes et tournées vers l'extérieur", () => {
    expect(FACES.map((f) => f.value)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const f of FACES) for (const c of f.corners) expect(f.normal.dot(c)).toBeCloseTo(REST_HEIGHT, 6);
  });
  it("oppose toujours des faces dont la somme fait 11", () => {
    for (const f of FACES) expect(FACES.find((o) => o.normal.dot(f.normal) < -0.999)!.value).toBe(11 - f.value);
  });
  it("pose le dé sur la face opposée, le résultat au-dessus et le chiffre droit", () => {
    for (const f of FACES) {
      const q = restingRotation(f.value);
      expect(f.normal.clone().applyQuaternion(q).distanceTo(new Vector3(0, 1, 0))).toBeLessThan(1e-6);
      expect(f.up.clone().applyQuaternion(q).distanceTo(new Vector3(0, 0, -1))).toBeLessThan(1e-6);
      expect(Math.min(...VERTICES.map((v) => v.clone().applyQuaternion(q).y))).toBeCloseTo(-REST_HEIGHT, 6);
    }
  });
  it("range tous les dés sans qu'ils se touchent", () => {
    for (const n of [1, 6, 13, 20]) {
      const { spots } = layout(n, 1.4);
      expect(spots).toHaveLength(n);
      spots.forEach((a, i) => spots.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(2.2)));
    }
  });
});
