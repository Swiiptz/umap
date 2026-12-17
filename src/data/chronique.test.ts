import { describe, expect, it } from "vitest";
import { additionalBacklinks, backlinks, excerpt, ficheBody, ficheVisible, fold, kindOf, mentionToken, parseMentions, pendingMention, plainText, refsIn, seasonOrder, sortFiches, type Fiche } from "./chronique";

describe("mentions", () => {
  const text = `Ailsa ${mentionToken("Ailsa Rennie", { type: "pj", id: "u1" })} rencontre ${mentionToken("Le Pendu", { type: "f", id: "p1" })} à ${mentionToken("Édimbourg", { type: "lieu", id: "edinburgh" })}.`;

  it("découpe texte et mentions", () => {
    const segs = parseMentions(text);
    expect(segs.filter((s) => "mention" in s)).toHaveLength(3);
    expect(segs[1]).toEqual({ mention: { type: "pj", id: "u1" }, label: "Ailsa Rennie" });
    expect(plainText(text)).toBe("Ailsa Ailsa Rennie rencontre Le Pendu à Édimbourg.");
  });

  it("liste les références sans doublon", () => {
    expect(refsIn(text + text).map((r) => `${r.type}:${r.id}`)).toEqual(["pj:u1", "f:p1", "lieu:edinburgh"]);
  });

  it("nettoie un libellé qui casserait la syntaxe", () => {
    expect(mentionToken("Le [vrai] nom\n", { type: "f", id: "x" })).toBe("@[Le vrai nom](f:x)");
  });

  it("laisse un @ ordinaire tranquille", () => {
    expect(parseMentions("écrire à mj@exemple.fr")).toEqual([{ text: "écrire à mj@exemple.fr" }]);
  });
});

describe("mention en cours de frappe", () => {
  it("repère @ suivi de quelques lettres", () => {
    expect(pendingMention("voir @Ail", 9)).toEqual({ start: 5, query: "Ail" });
    expect(pendingMention("voir @Le Pen", 12)).toEqual({ start: 5, query: "Le Pen" });
  });
  it("ignore une adresse, une nouvelle ligne ou un @ trop loin", () => {
    expect(pendingMention("mj@exemple", 10)).toBeNull();
    expect(pendingMention("@Ail\nsuite", 10)).toBeNull();
    expect(pendingMention("rien ici", 8)).toBeNull();
  });
});

describe("fiches", () => {
  const f = (id: string, data: Fiche) => ({ id, data });
  it("traite l'ancien carnet comme des séances", () => {
    const old: Fiche = { title: "Séance 1", content: "Récit" };
    expect(kindOf(old)).toBe("seance");
    expect(ficheBody(old)).toBe("Récit");
  });
  it("trouve les fiches qui mentionnent un lieu", () => {
    const list = [f("a", { body: mentionToken("Édimbourg", { type: "lieu", id: "edinburgh" }) }), f("b", { body: "rien" })];
    expect(backlinks(list, { type: "lieu", id: "edinburgh" }).map((x) => x.id)).toEqual(["a"]);
  });
  it("applique la visibilité comme sur les cartes", () => {
    expect(ficheVisible({ hidden: true }, false, "u1")).toBe(false);
    expect(ficheVisible({ only: ["u2"] }, false, "u1")).toBe(false);
    expect(ficheVisible({ only: ["u1"] }, false, "u1")).toBe(true);
    expect(ficheVisible({ hidden: true }, true, "u1")).toBe(true);
  });
  it("range séances par numéro, événements par date du monde, le reste par titre", () => {
    expect(sortFiches([f("1", { number: 1 }), f("3", { number: 3 }), f("2", { number: 2 })]).map((x) => x.id)).toEqual(["1", "2", "3"]);
    const evt = (id: string, when: string) => f(id, { kind: "evenement", when });
    expect(sortFiches([evt("c", "31 octobre 1999"), evt("a", "1767"), evt("b", "2 mars 1999")]).map((x) => x.id)).toEqual(["a", "b", "c"]);
    expect(sortFiches([f("b", { kind: "pnj", title: "Zoé" }), f("a", { kind: "pnj", title: "Élise" })]).map((x) => x.id)).toEqual(["a", "b"]);
  });
  it("ordonne les saisons : le passé, puis l'ordre des séances", () => {
    const list = [
      f("s3", { number: 3, season: "Saison 2" }),
      f("s1", { number: 1, season: "Saison 1" }),
      f("e1", { kind: "evenement", when: "1767", season: "Avant la chronique" }),
      f("e2", { kind: "evenement", when: "1999", seance: "s3" }),
      f("s9", { number: 9 }),
    ];
    expect(seasonOrder(list)).toEqual(["Avant la chronique", "Saison 1", "Saison 2", "Hors saison"]);
  });
  it("coupe un extrait au mot", () => {
    expect(excerpt("Un deux trois quatre", 12)).toBe("Un deux…");
  });
  it("compare sans accents ni casse", () => {
    expect(fold("Élise")).toBe("elise");
  });
});

describe("renvois complémentaires", () => {
  it("ne répète pas Gideon quand le récit et sa fiche se citent mutuellement", () => {
    const refs = refsIn("@[Gideon Hale](f:g) et @[La Loge du Chardon](f:l)");
    expect(additionalBacklinks([{id:"g"}],refs,[])).toEqual([]);
  });
  it("conserve les autres fiches, même si un lieu porte le même identifiant", () => {
    expect(additionalBacklinks([{id:"doc"},{id:"autre"}],refsIn("@[Ville](lieu:autre)"),[{id:"doc"}]))
      .toEqual([{id:"autre"}]);
  });
});
