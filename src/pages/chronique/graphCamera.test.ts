import { expect, it } from "vitest";
import { layout, moveCamera } from "./graphCamera";

it.each([1, 6, 7, 12, 51, 100])("place les %i liens sans pagination ni chevauchement vertical", count => {
  const {points,height} = layout(count);
  expect(points).toHaveLength(count);
  points.forEach(({y},i)=>{
    expect(y).toBeGreaterThan(30);
    expect(y+125).toBeLessThan(height);
    if (i>=2) expect(y-points[i-2].y).toBeGreaterThanOrEqual(166);
  });
});

it("conserve le point visé pendant le zoom et la translation à deux doigts",()=>{
  const start = {x:10,y:15,zoom:1};
  const a = {x:110,y:65}, b = {x:90,y:100};
  const next = moveCamera(start,a,b,2,.1);
  expect(next).toEqual({x:-110,y:0,zoom:2});
  expect(moveCamera(next,b,a,.5,.1)).toEqual(start);
});

it("garde le même ancrage aux limites du zoom",()=>{
  const origin = {x:0,y:0};
  const camera = {...origin,zoom:1};
  expect(moveCamera(camera,origin,origin,20,.2).zoom).toBe(4);
  expect(moveCamera(camera,origin,origin,.01,.2).zoom).toBe(.2);
});
