import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { refKey } from "../../data/chronique";
import { Rune } from "../../ui/runes";
import type { Candidate } from "./useChronique";
import { searchCandidates } from "./searchCandidates";
import "./linkPicker.css";

export function LinkDialog({title,close,children,inline}: {
  title:string; close:()=>void; children:ReactNode; inline?:boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (inline) {
      panel.current?.querySelector<HTMLElement>("textarea")?.focus();
      return;
    }
    const el = ref.current!;
    el.showModal();
    el.querySelector<HTMLElement>("input,textarea")?.focus();
    return () => el.close();
  },[inline]);
  const content = <div ref={panel}>
    <header><h2>{title}</h2><button type="button" aria-label="Fermer" onClick={close}>×</button></header>
    {children}
  </div>;
  if (inline) return <aside className="link-dialog link-inspector" aria-live="polite"
    onKeyDown={e=>{if(e.key==="Escape") close();}}>{content}</aside>;
  return createPortal(<dialog className="link-dialog" ref={ref} aria-label={title}
    onCancel={e => { e.preventDefault(); e.stopPropagation(); close(); }}
    onClick={e => { if (e.target === e.currentTarget) close(); }}>
    {content}
  </dialog>,document.body);
}

export function LinkPicker({title,options,choose,close,detail}: {
  title:string; options:Candidate[]; choose:(key:string)=>void; close:()=>void;
  detail?:(key:string)=>string;
}) {
  const [query,setQuery] = useState("");
  const [kind,setKind] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const kinds = [...new Set(options.map(c => c.hint))].sort();
  const results = searchCandidates(options.filter(c => !kind || c.hint === kind),query);
  useEffect(() => { list.current?.scrollTo(0,0); },[kind,query]);
  return <LinkDialog title={title} close={close}>
    <div className="link-search">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
        <circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6"/>
      </svg>
      <input ref={input} type="search" name="element" autoComplete="off" placeholder="Nom, type ou numéro de séance…"
      aria-label="Rechercher un élément" value={query} onChange={e=>setQuery(e.target.value)}
      onKeyDown={e=>{
        if (e.nativeEvent.isComposing || !results.length) return;
        if (e.key==="Enter") { e.preventDefault(); choose(refKey(results[0].ref)); }
        if (e.key==="ArrowDown" || e.key==="ArrowUp") {
          e.preventDefault();
          const buttons = list.current!.querySelectorAll("button");
          buttons[e.key==="ArrowDown" ? 0 : buttons.length-1].focus();
        }
      }}/>
      {query && <button type="button" aria-label="Effacer la recherche" onClick={()=>{setQuery("");input.current?.focus();}}>×</button>}
    </div>
    <div className={kinds.length>1 ? "picker-grid" : ""}>
    {kinds.length > 1 && <div className="picker-kinds" role="group" aria-label="Filtrer par type">
      {["",...kinds].map(k=><button type="button" key={k} aria-pressed={kind===k} onClick={()=>{setKind(k); input.current?.focus();}}>{k || "Tout"}<small>{k ? options.filter(c=>c.hint===k).length : options.length}</small></button>)}
    </div>}
    <div className="picker-matches">
    <small role="status">{results.length} résultat{results.length===1?"":"s"}</small>
    <div className="link-results" ref={list} onKeyDown={e=>{
      if (e.key!=="ArrowDown" && e.key!=="ArrowUp") return;
      e.preventDefault();
      const el = e.target as HTMLElement;
      const next = e.key==="ArrowDown" ? el.nextElementSibling : el.previousElementSibling;
      if (next instanceof HTMLElement) next.focus();
      else input.current?.focus();
    }}>
      {results.map(c=>{
        const key = refKey(c.ref);
        return <button type="button" key={key} style={{"--tone":c.tone} as CSSProperties} onClick={()=>choose(key)}>
          <i><Rune name={c.rune ?? "correspondance"} size={21}/></i>
          <span><small>{c.hint}{c.number && " nº "+c.number}</small>{c.label}</span>
          {detail && <small>{detail(key)}</small>}
        </button>;
      })}
      {!results.length && (options.length ? <button type="button" onClick={()=>{setKind("");setQuery("");}}>Effacer les filtres</button> : <p>Aucun élément disponible.</p>)}
    </div>
    </div>
    </div>
  </LinkDialog>;
}
