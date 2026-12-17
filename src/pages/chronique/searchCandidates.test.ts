import { expect, it } from "vitest";
import { searchCandidates } from "./searchCandidates";

it("retrouve les fiches par type, mots sans accents et numéro de séance", () => {
  const city = {ref:{type:"lieu" as const,id:"a"},hint:"Lieu",label:"Édimbourg",tone:""};
  const session = {ref:{type:"f" as const,id:"b"},hint:"Séance",number:2,label:"Retour à Édimbourg",tone:""};
  const entries = [session,city];
  expect(searchCandidates(entries,"EDIM")).toEqual([city,session]);
  expect(searchCandidates(entries,"2 edim seance")).toEqual([session]);
  expect(searchCandidates(entries,"edim lieu")).toEqual([city]);
  expect(searchCandidates(entries,"ailleurs")).toEqual([]);
});
