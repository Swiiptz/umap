import { describe, expect, it } from "vitest";
import { assignInks, INK_COLORS, sameInks } from "./inks";
import { PIN_COLORS } from "./places";

const p = (id: string, pion?: string) => ({ id, name: id.toUpperCase(), pion });
const colors = (inks: ReturnType<typeof assignInks>) => Object.values(inks).map((i) => i.color);

describe("encres des joueurs", () => {
  it("donne une couleur différente à chacun, même quand les pions se ressemblent", () => {
    const twelve = Array.from({ length: INK_COLORS.length }, (_, i) => p(`j${i}`, PIN_COLORS[1]));
    expect(new Set(colors(assignInks(twelve))).size).toBe(INK_COLORS.length);
  });
  it("suit le pion quand sa couleur est libre et ne donne jamais l'ivoire du MJ", () => {
    const inks = assignInks([p("a", PIN_COLORS[2]), p("b", PIN_COLORS.at(-1))]);
    expect(inks.a.color).toBe(PIN_COLORS[2]);
    expect(inks.b.color).not.toBe(PIN_COLORS.at(-1));
  });
  it("reste stable à l'arrivée d'un joueur et garde l'encre de ceux qui partent", () => {
    const first = assignInks([p("m", PIN_COLORS[1]), p("z")]);
    const then = assignInks([p("a", PIN_COLORS[1]), p("m", PIN_COLORS[1])], first);
    expect(then.m).toEqual(first.m);
    expect(then.z).toEqual(first.z);
    expect(new Set(colors(then)).size).toBe(3);
    expect(sameInks(then, assignInks([p("a", PIN_COLORS[1]), p("m", PIN_COLORS[1])], then))).toBe(true);
  });
  it("donne une encre à tout le monde au-delà de la palette", () => {
    const many = Array.from({ length: INK_COLORS.length + 3 }, (_, i) => p(`j${i}`));
    expect(colors(assignInks(many)).every((c) => INK_COLORS.includes(c))).toBe(true);
  });
});
