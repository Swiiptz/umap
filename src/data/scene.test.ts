import { describe,it,expect } from "vitest";
import { createMockBackend } from "./mockBackend";
import { ficheVisible, type Fiche } from "./chronique";
import { revealEntry,sceneKey,type Scene } from "./scene";

describe("révélations du MJ",()=>{
  const entry={id:"test-reveal",data:{title:"Lettre",hidden:true,only:[],updatedAt:1}};
  const path="journal/"+entry.id;
  it("réserve la découverte aux destinataires et conserve les épingles",async()=>{
    const db=createMockBackend();
    await db.setDoc(path,entry.data);
    await db.setDoc(sceneKey("gm"),{pins:["lieu"]});
    await revealEntry(db,"gm",entry,["alice","alice"],2);
    const f=await db.getDoc<Fiche>(path);
    expect(ficheVisible(f!,false,"alice")).toBe(true);
    expect(ficheVisible(f!,false,"bob")).toBe(false);
    expect(await db.getDoc<Scene>(sceneKey("gm"))).toEqual({pins:["lieu"],history:[{id:entry.id,at:2,only:["alice"]}]});
    await expect(revealEntry(db,"gm",entry,[],3)).rejects.toThrow();
    expect((await db.getDoc<Scene>(sceneKey("gm")))?.history).toHaveLength(1);
  });
  it("annule une confirmation périmée sans écrire dans l’historique",async()=>{
    const db=createMockBackend();
    await db.setDoc(path,{...entry.data,updatedAt:2});
    await expect(revealEntry(db,"gm",entry,[],3)).rejects.toThrow();
    expect((await db.getDoc<Fiche>(path))?.hidden).toBe(true);
    expect(await db.getDoc(sceneKey("gm"))).toBeNull();
  });
});
