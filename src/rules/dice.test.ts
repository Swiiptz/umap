import { describe, it, expect } from "vitest";
import { resolveRoll } from "./dice";
import { SPHERES } from "./m20";
import { ruleFor } from "./wiki";

describe("Jets de dés et roue", () => {
  it("distingue l’échec critique de l’annulation de réussites", () => {
    expect(resolveRoll([1,1,7],6,false)).toMatchObject({critical:false,successes:0});
    expect(resolveRoll([1,5,4],6,false)).toMatchObject({critical:true,successes:0});
    expect(resolveRoll([2,4,5],6,false)).toMatchObject({critical:false,successes:0});
  });
  it("applique les spécialités avant de soustraire les 1", () => {
    expect(resolveRoll([10,1,6],6,true)).toEqual({critical:false,successes:2,ones:1,raw:3});
    expect(resolveRoll([10,1,6],6,false).successes).toBe(1);
  });
  it.each(SPHERES)("cinq rangs nommés pour %s", name => {
    const labels = ruleFor(name)?.original?.sphereRanks?.map(r=>r.title.split("/")[0].trim()).filter(Boolean);
    expect(labels).toHaveLength(5);
  });
});
