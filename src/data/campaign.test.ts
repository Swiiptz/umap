import { describe, expect, it } from "vitest";
import { GM_UID } from "../config";
import type { Character } from "../rules/m20";
import type { Fiche } from "./chronique";
import { changeDiscovery, isVisible, REALMS, realmById, type Discoveries } from "./cosmology";
import { awardXp } from "./experience";
import { createMockBackend } from "./mockBackend";
import { moveEntry, timelineOrder } from "./timeline";

describe("Attributions d’expérience", () => {
  const reward = [{ delta: 3, at: 1, note: "Séance 2" }];

  it("crédite une fois chaque joueur en préservant son historique et les fiches du MJ", async () => {
    const b = createMockBackend();
    const ids = ["demo-pj-ailsa","demo-pj-callum"];
    await awardXp(b,[...ids,ids[0],GM_UID],reward);
    const first = await b.getDoc<Character>(`characters/${ids[0]}`);
    expect(first?.xp).toBe(7);
    expect(first?.xpLog).toHaveLength(2);
    expect(first?.identity?.name).toBe("Ailsa Rennie");
    expect(await b.getDoc(`characters/${ids[1]}`)).toMatchObject({xp:3,xpLog:reward});
    expect(await b.getDoc(`characters/${GM_UID}`)).toBeNull();
    expect((await b.getDoc<Character>("npcs/demo-gideon"))?.xpLog).toBeUndefined();
  });

  it("annule toute l’attribution quand une fiche manque", async () => {
    const b = createMockBackend();
    await expect(awardXp(b,["demo-pj-ailsa","absent"],reward)).rejects.toThrow();
    expect(await b.getDoc("characters/demo-pj-ailsa")).toMatchObject({xp:4});
    expect(await b.getDoc("characters/absent")).toBeNull();
  });
});

describe("Royaumes", () => {
  it("préserve les autres découvertes et masque un sous-royaume avec son parent", async () => {
    const b = createMockBackend();
    const child = REALMS.find(r => r.parent && r.parent !== "earth")!;
    const parent = realmById.get(child.parent!)!;
    const visible = async () => new Set((await b.getDoc<Discoveries>("shared/unlocked"))!.list);
    await expect(changeDiscovery(b,child,true)).rejects.toThrow();
    await changeDiscovery(b,realmById.get("earth")!,false);
    await changeDiscovery(b,parent,true);
    await changeDiscovery(b,child,true);
    expect(isVisible(child,await visible())).toBe(true);
    await changeDiscovery(b,parent,false);
    expect(isVisible(child,await visible())).toBe(false);
    expect((await visible()).has("earth")).toBe(true);
    await changeDiscovery(b,parent,true);
    expect(isVisible(child,await visible())).toBe(true);
  });
});

describe("Chronologie", () => {
  it("rattache et détache sans changer la date, le contenu ou la visibilité", async () => {
    const b = createMockBackend();
    const id = "demo-evt-lettre";
    const path = "journal/"+id;
    const source = await b.getDoc<Fiche>(path);
    await moveEntry(b,await b.listCollection("journal"),id,"demo-seance-2",true);
    expect(await b.getDoc(path)).toMatchObject({...source, seance:"demo-seance-2"});
    await moveEntry(b,await b.listCollection("journal"),id,"season:Avant la chronique",false);
    expect(await b.getDoc(path)).toMatchObject({...source, season:"Avant la chronique",seance:""});
  });
  it("déplace des événements de même date et conserve les numéros de séance", async () => {
    const b = createMockBackend();
    for(const id of ["a","b","c"]) await b.setDoc("journal/"+id,{kind:"evenement",title:id,when:"1999"});
    const read = async () => (await b.listCollection<Fiche>("journal")).filter(f => f.data.when === "1999");
    await moveEntry(b,await read(),"c","a",true);
    expect(timelineOrder(await read()).map(e=>e.id)).toEqual(["a","c","b"]);
    const sessions = async () => (await b.listCollection<Fiche>("journal")).filter(f=>f.data.kind==="seance");
    await moveEntry(b,await sessions(),"demo-seance-2","demo-seance-1",false);
    expect(timelineOrder(await sessions()).map(s=>s.data.number)).toEqual([2,1]);
  });
});
