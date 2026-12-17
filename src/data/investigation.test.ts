import { describe, expect, it } from "vitest";
import { connectEvidence, linkSuggestions, saveTheory, type Theory } from "./investigation";

const candidates = ["a","b"].map(id => ({ref:{type:"f" as const,id}}));
const theory: Theory = {id:"1",from:"f:a",to:"f:b",text:" La lettre est un piège. ",status:"open"};

describe("tableau d’enquête", () => {
  it("suggère les liens indirects documentés sans réutiliser les hypothèses", () => {
    const nodes = [...candidates,{ref:{type:"f" as const,id:"c"}}];
    const graph = connectEvidence(nodes,[{id:"b",data:{body:"@[A](f:a) @[C](f:c)"}}],[]);
    expect([...linkSuggestions(graph,"f:a")]).toEqual([["f:c",1]]);
    const personal = connectEvidence(nodes,[{id:"b",data:{body:"@[C](f:c)"}}],[theory]);
    expect(linkSuggestions(personal,"f:a").size).toBe(0);
  });
  it("fusionne mentions réciproques, rattachement et hypothèse sans confondre leur origine", () => {
    const graph = connectEvidence(candidates,[
      {id:"a",data:{body:"@[B](f:b) @[B](f:b)",faction:"b"}},
      {id:"b",data:{body:"@[A](f:a)"}},
    ],[theory]);
    expect(graph.get("f:a")?.size).toBe(1);
    expect(graph.get("f:b")?.get("f:a")).toEqual({documented:true,mentions:"both",reasons:["Mention dans le texte","Appartenance à la faction"],theory});
  });
  it("ne révèle ni cible masquée ni piste associée, même après retrait d’accès", () => {
    const graph = connectEvidence(candidates.slice(0,1),[{id:"a",data:{body:"@[secret](f:b) @[A](f:a)"}}],[theory]);
    expect(graph.has("f:b")).toBe(false);
    expect(graph.get("f:a")?.size).toBe(0);
  });
  it("distingue lieu, fiche et personnage portant le même identifiant", () => {
    const graph = connectEvidence([...candidates,{ref:{type:"lieu",id:"a"}},{ref:{type:"pj",id:"a"}}],
      [{id:"a",data:{body:"@[Ville](lieu:a)",present:["a"]}}],[]);
    expect(graph.get("pj:a")?.get("f:a")?.reasons).toEqual(["Présence à la séance"]);
    expect([...graph.get("f:a")!.keys()]).toEqual(["lieu:a","pj:a"]);
  });
  it("évite le doublon inverse et autorise la révision d’une piste", () => {
    const list = saveTheory([],theory);
    expect(() => saveTheory(list,{...theory,id:"2",from:theory.to,to:theory.from})).toThrow();
    expect(saveTheory(list,{...theory,status:"confirmed"})).toEqual([{...theory,status:"confirmed",text:theory.text.trim()}]);
    expect(() => saveTheory(list,{...theory,text:" "})).toThrow();
  });
});
