import { describe, expect, it } from "vitest";
import { ABILITY_GROUPS, AFFILIATIONS, ARCHETYPES, ATTRIBUTES, BACKGROUNDS, ESSENCES, SECTS, SPHERES } from "./m20";
import { ruleTextParts, sectionEmphasis } from "./wikiPresentation";
import { ruleArticle, rulePath, searchRules } from "./wikiIndex";
import { RULES, MAGIC_DIFFICULTY, WONDER_RULES, botchParadox, ruleFor } from "./wiki";

describe("wiki des règles", () => {
  it("a une entrée pour chaque trait de la fiche", () => {
    const names = [
      ...Object.values(ATTRIBUTES).flat(),
      ...ABILITY_GROUPS.flatMap((g) => [...g.primary, ...g.secondary]),
      ...SPHERES,
      ...BACKGROUNDS.map((b) => b.name),
      "Arété",
      "Volonté",
      "Quintessence",
      "Paradoxe",
      "Santé",
      "Atouts et handicaps",
      ...ESSENCES,
      ...ARCHETYPES,
      ...AFFILIATIONS,
      ...Object.values(SECTS).flatMap((s) => Object.keys(s)),
    ];
    expect(names.filter((n) => !ruleFor(n))).toEqual([]);
  });

  it("décrit les cinq niveaux de chaque Sphère", () => {
    for (const s of SPHERES) expect(ruleFor(s)?.levels).toHaveLength(5);
  });
});

describe("faits chiffrés", () => {
  it("applique les trois barèmes de difficulté et de Paradoxe", () => {
    expect(MAGIC_DIFFICULTY.map(d => d.offset)).toEqual([3, 4, 5]);
    expect(botchParadox(1)).toEqual([1, 2, 4]);
    expect(botchParadox(5)).toEqual([5, 6, 12]);
  });
  it("conserve les seuils des Prodiges p. 656", () => {
    expect(WONDER_RULES).toEqual({ fetishDifficulty: 7, quintessencePerAmuletDot: 5, amuletPrime: 2, minimumCreationQuintessencePerDot: 5 });
  });
});

describe("aide détaillée vérifiée sur M20 VF", () => {
  it("décrit les rangs propres aux attributs et capacités officiels, sans échelle générique", () => {
    const names = [...Object.values(ATTRIBUTES).flat(), ...ABILITY_GROUPS.flatMap(g => [...g.primary, ...g.secondary])];
    for (const name of names.filter(n => n !== "Cultures étrangères")) {
      const entry = ruleFor(name)!;
      expect(entry.levels, name).toHaveLength(5);
      expect(entry.levels, name).not.toEqual(["Novice", "Entraîné", "Compétent", "Expert", "Maître"]);
      expect(entry.levels, name).not.toEqual(["Faible", "Moyen", "Bon", "Exceptionnel", "Hors du commun"]);
      expect(entry.sections?.some(s => s.title.startsWith("Exemple de jeu")), name).toBe(true);
    }
  });
  it("distingue les capacités maison et les trois règles sans entraînement", () => {
    expect(ruleFor("Cultures étrangères")?.kind).toBe("Capacité maison");
    expect(ruleFor("Cultures étrangères")?.levels).toBeUndefined();
    const zero = (name: string) => ruleFor(name)?.sections?.find(s => s.title === "Avec zéro point")?.text;
    expect(zero("Bagarre")).toContain("seul attribut");
    expect(zero("Conduite")).toContain("augmentée de 1");
    expect(zero("Médecine")).toContain("aucun jet");
  });
  it("couvre les réserves, les rubriques et les limites des neuf Sphères", () => {
    for (const name of ["Attributs", "Capacités", "Sphères", "Historiques", "Focus", "Expérience", "Volonté disponible", "Nature", "Attitude", "Sphère d'affinité", "Invalidité"]) expect(ruleFor(name), name).toBeDefined();
    for (const name of SPHERES) {
      expect(ruleFor(name)?.sections?.some(s => s.title === "Possibilités, combinaisons et limites"), name).toBe(true);
    }
    expect(ruleFor("Vol")?.text).toContain("vol aérien");
    expect(ruleFor("Aplomb")?.text).toContain("explication plausible");
    expect(ruleFor("Arété")?.sections?.[0].text).toContain("Volonté permanente");
    expect(ruleFor("Totem")?.levels?.[4]).toContain("+3 dés");
  });
});

describe("navigation du wiki", () => {
  it("ouvre une URL distincte pour chaque règle et résout les anciens libellés de la fiche", () => {
    const paths = Object.keys(RULES).map(name => rulePath(name)!);
    expect(new Set(paths).size).toBe(paths.length);
    for (const [name, entry] of Object.entries(RULES)) {
      expect(ruleArticle(rulePath(name)!.slice("/regles/".length))?.entry, name).toBe(entry);
    }
    expect(rulePath("Merveille")).toBe(rulePath("Prodige"));
    expect(ruleArticle("regle-introuvable")).toBeUndefined();
  });

  it("recherche aussi dans les niveaux et les règles détaillées, sans exiger les accents", () => {
    const names = (query: string) => searchRules(query).flatMap(section => section.articles.map(article => article.name));
    expect(names("arete")).toContain("Arété");
    expect(names("soeurs d’hippolyte")).toContain("Sœurs d'Hippolyte");
    expect(names("Merveille")).toContain("Prodige");
    expect(names("telepathie")).toContain("Psyché");
    expect(names("sens aiguises")).toContain("Atouts et handicaps");
    expect(ruleFor("Handicap")).toBe(ruleFor("Santé"));
    expect(names("interruption difficulte")).toContain("Rituels");
    expect(names("mot-inexistant-356")).toEqual([]);
  });
});

describe("mise en valeur des règles", () => {
  it("reconnaît les jets et les valeurs sans modifier le texte source", () => {
    const text = "Lancez Perception + Rêve à difficulté 6. M20 VF p. 324.";
    const parts = ruleTextParts(text);
    expect(parts.map(part => part.text).join("")).toBe(text);
    expect(parts.filter(part => part.important).map(part => part.text)).toEqual(["Perception + Rêve", "difficulté 6"]);
    expect(ruleTextParts("Dextérité + Tir à l’arc")[0]?.important).toBe(true);
  });

  it("distingue les exemples, les limites et les options du livre", () => {
    expect(sectionEmphasis("5. Exemple de lecture des dés")).toBe("example");
    expect(sectionEmphasis("Limite de jets")).toBe("limit");
    expect(sectionEmphasis("15. Répartition des réussites : une option du livre")).toBe("option");
    expect(sectionEmphasis("Paradigme")).toBeUndefined();
  });
});

describe("extraits du livre", () => {
  it("relie chaque rang publié à sa traduction, son original et la recherche", () => {
    for (const name of SPHERES) {
      const ranks = ruleFor(name)?.archsphere ?? [];
      expect(ranks.map(r => r.rank), name).toEqual([6, 7, 8, 9]);
      for (const rank of ranks) {
        expect(rank.text.length, rank.title).toBeGreaterThan(90);
        expect(rank.english.length, rank.englishTitle).toBeGreaterThan(90);
        for (const title of [rank.title, rank.englishTitle]) {
          expect(searchRules(title).flatMap(s => s.articles.map(a => a.name))).toContain(name);
        }
      }
    }
  });

  it("réserve les extraits aux articles officiels et conserve les rangs du livre", () => {
    for (const [name, entry] of Object.entries(RULES)) {
      if (name === "Campagne de Mage en bref" || entry.kind === "Capacité maison") {
        expect(entry.original).toBeUndefined();
        continue;
      }
      expect(entry.original?.paragraphs.length, name).toBeGreaterThan(0);
      if (["Talent", "Compétence", "Connaissance", "Attribut"].includes(entry.kind)) {
        expect(entry.original?.ranks, name).toHaveLength(5);
      }
    }
    for (const name of SPHERES) {
      const ranks = ruleFor(name)?.original?.sphereRanks;
      expect(ranks, name).toHaveLength(5);
      expect(ranks?.every(rank => rank.title && rank.text.length > 100)).toBe(true);
    }
    expect(ruleFor("Sphères")?.original?.archmastery).toContain("niveaux 6 à 10");
    expect(ruleFor("Contacts")?.original?.ranks).toHaveLength(10);
    expect(ruleFor("Dextérité")?.original?.ranks?.[2]).toBe("Bon : vous êtes adroit et avez le pied sûr.");
  });
});
