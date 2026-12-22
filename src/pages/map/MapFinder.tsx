import {useState} from "react";
import {MapGlyph,PinGlyph} from "../../ui/PinGlyph";
import {pinIcon,type PinKind} from "../../data/places";
import {searchPoints} from "./pointSearch";
import type {MapStop} from "./mapNavigation";
import {Dialog} from "./MapForms";

type Entry = {key:string; data:{name:string;tags?:string[];kind?:PinKind;icon?:string;hidden?:boolean}; favorite:boolean; pawn?:boolean};
type Saved = {name:string; view:MapStop};

function readViews(key:string): Saved[] {
  try {
    const data=JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data)?data.filter(v=>typeof v?.name==="string" && v.view?.zoom>0 &&
      [v.view.zoom,v.view.x,v.view.y].every(Number.isFinite)):[];
  } catch {return [];}
}

export function MapFinder({entries,choose,close,storageKey,snapshot,restore}:{
  entries:Entry[];choose:(key:string)=>void; close:()=>void;
  storageKey:string; snapshot:()=>MapStop; restore:(view:MapStop)=>void;
}){
  const [query,setQuery]=useState("");
  const [only,setOnly]=useState(false);
  const [views,setViews]=useState(()=>readViews(storageKey));
  const [name,setName]=useState("");
  const [error,setError]=useState(false);
  function save(list:Saved[]){
    try {localStorage.setItem(storageKey,JSON.stringify(list));setViews(list);setName("");setError(false);}
    catch {setError(true);}
  }
  const results=searchPoints(entries.filter(i=>!only||i.favorite),query);
  const store=()=>{if(name.trim())save([...views,{name:name.trim(),view:{...snapshot(),key:null}}]);};
  return <Dialog title="Explorer la carte" onCancel={close} actions={<button className="btn" type="button" onClick={close}>Fermer</button>}
    onSubmit={()=>{if(results.length)choose(results[0].key);}}>
    <div className="pm-find" onKeyDown={e=>{
      if(!["ArrowDown","ArrowUp"].includes(e.key))return;
      const list=Array.from(e.currentTarget.querySelectorAll<HTMLElement>("input,button[data-result]"));
      const i=list.indexOf(e.target as HTMLElement);
      if(i<0)return;
      e.preventDefault();
      list[(i+list.length+(e.key==="ArrowDown"?1:-1))].focus();
    }}>
      <label className="field"><input type="search" onKeyDown={e=>{if(e.key==="Enter"&&!e.nativeEvent.isComposing){e.preventDefault();if(results[0])choose(results[0].key);}}} aria-label="Rechercher sur la carte" placeholder="Lieu, pion ou étiquette…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <button type="button" className="pm-chip" aria-pressed={only} onClick={()=>setOnly(!only)}><MapGlyph name="favori" filled={only}/> Favoris</button>
      <div className="pm-find-list">
        {results.map(i=><button type="button" key={i.key} data-result onClick={()=>choose(i.key)}>
          {i.pawn?<MapGlyph name="pion"/>:i.data.kind==="model"?<MapGlyph name="modele"/>:i.data.kind==="label"?<MapGlyph name="texte"/>:<PinGlyph icon={pinIcon(i.data.icon)}/>}
          <span>{i.data.name}{!!i.data.tags?.length && <small>{i.data.tags.join(" · ")}</small>}</span>
          {i.data.hidden && <MapGlyph name="masque" size={15}/>}{i.favorite && <MapGlyph name="favori" size={15} filled/>}</button>)}
        {!results.length && <p role="status">Aucun résultat sur cette carte.</p>}
      </div>
    </div>
    <details><summary>Mes vues sur cet appareil · {views.length}</summary>
      {views.map((v,i)=><div key={i} className="pm-find-row">
        <button type="button" className="pm-link" onClick={()=>restore(v.view)}>{v.name}</button>
        <button type="button" className="pm-tool" aria-label={"Supprimer la vue "+v.name} onClick={()=>save(views.filter(x=>x!==v))}><MapGlyph name="corbeille"/></button>
      </div>)}
      <div className="pm-find-row">
        <label className="field"><input aria-label="Nom de la vue" placeholder="Nom du cadrage" maxLength={60} value={name}
          onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();store();}}} onChange={e=>setName(e.target.value)}/></label>
        <button type="button" className="btn" disabled={!name.trim()} onClick={store}>Enregistrer</button>
      </div>
      {error && <p role="alert">Stockage local indisponible.</p>}
    </details>
  </Dialog>;
}
