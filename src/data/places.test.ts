import { describe, expect, it } from "vitest";
import { groupOffset, moveMap, orderedMaps, childMaps, descendantCount, mapAncestors, mapAndDescendants, mapTree, rootMaps, pionSeen, knownAs, type Pion, type PlaceMap } from "./places";

const m = (key: string, parent?: string, realm = "earth"): PlaceMap => ({ key, realm, name: key, subtitle: "", image: "", width: 1, height: 1, parent });

describe("arbre des cartes", () => {
  const maps = [m("ville"), m("quartier", "ville"), m("taverne", "quartier"), m("cave", "taverne"), m("parc", "ville"), m("autre"), m("ailleurs", "ville", "umbra")];

  it("ne garde en principales que les cartes sans parente du royaume", () => {
    expect(rootMaps(maps, "earth").map((x) => x.key)).toEqual(["ville", "autre"]);
    // une parente d'un autre royaume ne compte pas
    expect(rootMaps(maps, "umbra").map((x) => x.key)).toEqual(["ailleurs"]);
  });

  it("donne les enfants, le chemin et le nombre de cartes contenues", () => {
    expect(childMaps(maps, "ville").map((x) => x.key)).toEqual(["quartier", "parc"]);
    expect(mapAncestors(maps, maps[3]).map((x) => x.key)).toEqual(["ville", "quartier", "taverne"]);
    expect(descendantCount(maps, "ville")).toBe(4);
  });

  it("range l'arbre par profondeur et empêche les boucles", () => {
    expect(mapTree(maps, "earth").map((x) => `${x.depth}:${x.map.key}`)).toEqual(["0:autre", "0:ville", "1:parc", "1:quartier", "2:taverne", "3:cave"]);
    expect([...mapAndDescendants(maps, "quartier")].sort()).toEqual(["cave", "quartier", "taverne"]);
  });

  it("ne perd pas les cartes prises dans une boucle", () => {
    const loop = [m("a", "b"), m("b", "a")];
    expect(rootMaps(loop, "earth").length).toBe(2);
    expect(mapTree(loop, "earth").length).toBe(2);
    expect(mapAncestors(loop, loop[0]).map((x) => x.key)).toEqual(["b"]);
  });
});

describe("classement des cartes", () => {
  it("ignore les clés inaccessibles et garde les nouvelles cartes à la fin", () => {
    const visible = [m("ville"),m("parc"),m("île")];
    expect(orderedMaps(visible, ["secret","parc","ville"]).map(x => x.key)).toEqual(["parc","ville","île"]);
    expect(visible[0].key).toBe("ville");
  });
  it("déplace dans les deux sens sans modifier la liste source", () => {
    const original = ["a","b","c"];
    const next = moveMap(original,"a",2);
    expect(next).toEqual(["b","c","a"]);
    expect(moveMap(next,"a",0)).toEqual(original);
    expect(moveMap(original,"inconnu",1)).toEqual(original);
    expect(moveMap(original,"b",-1)).toEqual(original);
  });
});

it("conserve l’écart entre les points et limite le déplacement aux bords", () => {
  const group = [{x:.25,y:.5},{x:.75,y:.75}];
  expect(groupOffset(group,{x:1,y:0})).toEqual({x:.25,y:-.5});
  expect(groupOffset(group,{x:.5,y:.625})).toEqual({x:0,y:0});
});

describe("pion d'un PNJ", () => {
  const map = { ...m("ville"), width: 100, height: 100 };
  const pion: Pion = { map: "ville", x: .5, y: .5, name: "Gideon", color: "#fff", npc: true, fiche: "g" };
  it("ne montre à un joueur ni un PNJ caché ni un PNJ dans le brouillard", () => {
    expect(pionSeen(pion, map, null, false)).toBe(true);
    expect(pionSeen(pion, map, undefined, false)).toBe(false);
    expect(pionSeen({ ...pion, hidden: true }, map, null, false)).toBe(false);
    expect(pionSeen(pion, map, { enabled: true }, false)).toBe(false);
    expect(pionSeen({ ...pion, hidden: true }, map, { enabled: true }, true)).toBe(true);
  });
  it("reste incognito sous un autre nom", () => {
    expect(knownAs(pion, "Gideon ")).toBe(true);
    expect(knownAs({ ...pion, name: "Homme en gris" }, "Gideon")).toBe(false);
  });
});
