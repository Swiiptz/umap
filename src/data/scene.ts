import type { Backend, DocSnapshot } from "./backend";
import { chroniquePaths, ficheTitle, type Fiche } from "./chronique";

export type Scene = {pins?:string[]; history?:{id:string; at:number; only:string[]}[]};
export const sceneKey = (uid:string) => "users/"+uid+"/journal/_scene";

// La révélation et sa trace doivent réussir ou échouer ensemble.
export function revealEntry(backend:Backend, uid:string, fiche:DocSnapshot<Fiche>, only:string[], at=Date.now()) {
  const scene=sceneKey(uid);
  const audience=[...new Set(only)];
  return backend.modifyDoc<Fiche & Scene>([chroniquePaths.fiche(fiche.id),scene],(current,path)=>{
    if(path===scene) return {history:[{id:fiche.id,at,only:audience},...(current?.history??[])].slice(0,200)};
    if(!current?.hidden || current.updatedAt!==fiche.data.updatedAt ||
      JSON.stringify(current.only)!==JSON.stringify(fiche.data.only) ||
      ficheTitle(current)!==ficheTitle(fiche.data)) throw new Error("Fiche modifiée");
    return {hidden:false,only:audience,updatedAt:at,revealedAt:at};
  });
}
