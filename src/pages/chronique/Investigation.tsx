import { GraphViewport } from "./GraphViewport";
import { layout } from "./graphCamera";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useBackend, useDoc } from "../../data/BackendProvider";
import { chroniquePaths, refKey } from "../../data/chronique";
import { type Connection, connectEvidence, linkSuggestions, saveTheory, type Notebook, type Theory } from "../../data/investigation";
import { newId } from "../../data/places";
import { Sigil } from "../../ui/Celestial";
import { Rune } from "../../ui/runes";
import type { Candidate, Index } from "./useChronique";
import { LinkDialog, LinkPicker } from "./LinkPicker";
import "./investigation.css";

const states = {open:"À vérifier", confirmed:"Confirmée", rejected:"Écartée"};
const colour = (c: Candidate) => ({ "--tone":c.tone } as CSSProperties);
const target = (key:string) => "?centre="+encodeURIComponent(key);
const empty: Theory[] = [];

export function Investigation({index}: {index: Index}) {
  const [portrait,setPortrait] = useState(()=>matchMedia("(max-width: 600px)").matches);
  const [compact,setCompact] = useState(()=>matchMedia("(max-width: 1050px)").matches);
  useEffect(()=>{
    const media = matchMedia("(max-width: 1050px)");
    const narrow = matchMedia("(max-width: 600px)");
    const update = ()=>{setCompact(media.matches);setPortrait(narrow.matches);};
    media.addEventListener("change",update);
    narrow.addEventListener("change",update);
    return ()=>{media.removeEventListener("change",update);narrow.removeEventListener("change",update);};
  },[]);
  const [deep,setDeep] = useState(()=>{
    try {return sessionStorage.getItem("umbra-depth-"+index.uid)==="2";} catch {return false;}
  });
  useEffect(()=>{
    try {sessionStorage.setItem("umbra-depth-"+index.uid,deep?"2":"1");} catch { /* facultatif */ }
  },[deep,index.uid]);
  const [hover,setHover] = useState<string|null>(null);
  const [picker,setPicker] = useState<"centre"|"link"|null>(null);
  const [selection,select] = useState<{source:string;key:string;edit:boolean}|null>(null);
  const [message,setMessage] = useState("");
  const [params,setParams] = useSearchParams();
  const path = chroniquePaths.myNote(index.uid,"_enquete");
  const notebook = useDoc<Notebook>(path);
  const saved = notebook?.theories ?? empty;
  const nodes = useMemo(() => new Map(index.candidates.map(c => [refKey(c.ref),c])),[index.candidates]);
  const graph = useMemo(() => connectEvidence(index.candidates,index.fiches,saved),[index.candidates,index.fiches,saved]);
  const ranked = [...nodes.keys()].sort((a,b) => graph.get(b)!.size - graph.get(a)!.size);
  const [start] = useState(ranked[0]);
  const centre = params.get("centre") || (nodes.has(start) ? start : ranked[0]);
  const source = nodes.get(centre);
  if (!ranked.length) return <p className="chq-quiet">Les liens apparaîtront dès la première découverte.</p>;
  if (!source) return <Link to="/chronique/enquete">Cet élément est indisponible. Revenir à l’enquête</Link>;
  const connections = graph.get(centre)!;
  const visible = [...connections];
  const adjacent = linkSuggestions(graph,centre);
  const indirect = deep ? [...adjacent.keys()] : [];
  const initial = layout(visible.length,portrait);
  const sides=[0,0];
  const directIndex = new Map(visible.map(([id],i)=>[id,i]));
  const outskirts=indirect.map(key=>{
    const parents=[...graph.get(key)!].flatMap(([via,edge])=>{
      const index=directIndex.get(via);
      return index!==undefined && edge.documented && connections.get(via)?.documented ? [index] : [];
    });
    const balance=parents.reduce((sum,i)=>sum+(i%2===0?-1:1),0);
    const side=balance===0 ? Number(sides[0]>sides[1]) : Number(balance>0);
    return {key,c:nodes.get(key)!,side,row:sides[side]++,parents};
  });
  const height=Math.max(initial.height,Math.max(...sides)*166+30)+(indirect.length?64:0);
  const cy=height/2-40;
  const points=initial.points.map(p=>({...p,y:p.y+cy-initial.cy}));
  const extra=outskirts.map(n=>({...n,x:n.side?840:-120,y:cy+(n.row-(sides[n.side]-1)/2)*166}));
  const left=sides[0]?230:0;
  const right=sides[1]?230:0;
  const width=initial.width*(720+left+right)/720;
  const details = index.resolve(source.ref,source.label);
  const selected = selection?.source===centre ? nodes.get(selection.key) : undefined;
  const inspect = (key:string,edit=false) => {
    setPicker(null);
    setMessage("");
    select({source:centre,key,edit});
  };
  const shared = adjacent;
  const score = (key:string) => picker==="link"
    ? shared.get(key) ?? -Number(connections.has(key))
    : Number(connections.has(key));
  const options = ranked.filter(k=>k!==centre).sort((a,b)=>score(b)-score(a)).map(k=>nodes.get(k)!);
  const count = (n:number) => n+" lien"+(n===1?"":"s");
  const theories = saved.filter(t => nodes.has(t.from) && nodes.has(t.to));
  const previous = params.get("depuis");
  const back = previous && previous!==centre ? nodes.get(previous) : undefined;
  const follow = (key:string) => target(key)+"&depuis="+encodeURIComponent(centre);
  const highlight = (hover && (connections.has(hover)||indirect.includes(hover))) ? hover : selected ? selection?.key : null;
  const toggle = (key:string) => selected===nodes.get(key) ? select(null) : inspect(key);
  const branches = visible.map(([key,link],i)=>({
    key,link,c:nodes.get(key)!,...points[i],
  }));
  return <section className="inquiry" aria-label="Tableau d’enquête">
    <div className="inquiry-map" inert={!!selected && !!selection?.edit && !compact}>
      <header>
        <button className="btn" aria-haspopup="dialog" disabled={!options.length} onClick={()=>setPicker("centre")}>
          <Rune name="correspondance" size={18}/> Changer de centre
        </button>
        <span aria-live="polite">{count(connections.size)}</span>
        <button className="btn btn-primary" aria-haspopup="dialog" disabled={!options.length || notebook===undefined}
          onClick={()=>setPicker("link")}>+ Relier à…</button>
      </header>
      <GraphViewport memory={"umbra-camera-"+index.uid+"-"+centre+"-"+deep} key={centre} width={width} height={height} footer={<>
        {adjacent.size>0 && <button className="btn btn-small sky-depth" aria-pressed={deep}
          onClick={()=>{setHover(null);setDeep(!deep);}}>{deep?"Liens directs":"Niveau 2 · +"+adjacent.size}</button>}
        {back && previous ? <Link className="sky-back" to={target(previous)}>← {back.label}</Link>
          : <div className="inquiry-legend"><span>Chronique</span><span>Hypothèse seule</span></div>}
      </>}>
      <div className="sky-content" style={{position:"relative",width:initial.width,left:left*initial.width/720}} onKeyDown={event=>{
        if (event.key==="Escape") { select(null); setHover(null); return; }
        if (!["ArrowRight","ArrowDown","ArrowLeft","ArrowUp"].includes(event.key)) return;
        const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(".inquiry-node"));
        if (!buttons.length) return;
        event.preventDefault();
        const index = buttons.indexOf(event.target as HTMLButtonElement);
        const vertical = event.key==="ArrowUp" || event.key==="ArrowDown";
        const step = vertical && buttons.length>2 ? 2 : 1;
        const delta = event.key==="ArrowLeft" || event.key==="ArrowUp" ? -step : step;
        const next = index+delta;
        buttons[index<0 ? 0 : next>=buttons.length ? 0 : next<0 ? buttons.length-1 : next].focus();
      }}>
        <svg className="sky-dial" style={{top:cy}} viewBox="-200 -200 400 400" fill="none" stroke="currentColor" aria-hidden="true">
          {[70,116,174,181].map(r=><circle key={r} r={r} opacity=".35"/>)}
          <circle r="169" strokeDasharray="1 4.9" strokeWidth="5"/>
          {Array.from({length:24},(_,i)=><g key={i} transform={"rotate("+i*15+")"}>
            <path d="M0 -163V-178"/>
            {i%3===0 && <path d="M0 -194L3 -181L0 -176L-3 -181Z" fill="currentColor"/>}
          </g>)}
        </svg>
        <svg className="sky-lines" style={{overflow:"visible"}} viewBox={"0 0 720 "+height} preserveAspectRatio="none" fill="none" aria-hidden="true">
          {extra.flatMap(node=>node.parents.map(index=>{
            const branch=branches[index];
            const lit=highlight===branch.key || highlight===node.key;
            const bend = node.side ? 720 : 0;
            const path = index%2===node.side
              ? "M"+branch.x+" "+branch.y+" C"+bend+" "+branch.y+" "+bend+" "+node.y+" "+node.x+" "+node.y
              : "M"+branch.x+" "+branch.y+" C"+(720-bend)+" "+branch.y+" "+(720-bend)+" 12 "+(720-bend)+" 12 H"+bend+" Q"+bend+" "+node.y+" "+node.x+" "+node.y;
            return <path key={node.key+"|"+branch.key} pointerEvents="none"
              d={path} stroke={lit ? node.c.tone : "var(--gold)"} strokeWidth={lit?2:1} opacity={lit ? .96 : .48}/>;
          }))}
          {branches.map(({key,c,link,x,y})=>{
            const active = highlight===key || !!(highlight && adjacent.has(highlight) && link.documented && graph.get(highlight)?.get(key)?.documented);
            const d = "M360 "+cy+" C"+(360+(x-360)*.55)+" "+cy+" "+(360+(x-360)*.45)+" "+y+" "+x+" "+y;
            return <g key={key} className={active?"is-lit":""} style={{color:link.documented?c.tone:"var(--gold)"}}
              opacity={active ? 1 : highlight ? .34 : .78} onPointerEnter={()=>setHover(key)}
              onPointerLeave={()=>setHover(null)} onClick={()=>toggle(key)}>
              <path d={d} stroke="transparent" strokeWidth="22" pointerEvents="stroke"/>
              <path d={d} stroke="currentColor" strokeWidth={active?2.5:1.5} strokeDasharray={link.documented?undefined:"5 6"}/>
              <path transform={"translate("+(360+x)/2+" "+(cy+y)/2+")"} d="M0 -5L5 0L0 5L-5 0Z" fill={active?"currentColor":"var(--ink-1)"} stroke="currentColor"/>
            </g>;
          })}
        </svg>
        <div className="inquiry-core" style={{...colour(source),top:cy}}>
          <Sigil rune={source.rune ?? "correspondance"}/>
          <small>{source.hint}</small>
          <h2 title={source.label}>{source.label}</h2>
          {details.to && <Link to={details.to}>Ouvrir {source.ref.type === "lieu" ? "la carte" : "la fiche"}</Link>}
        </div>
        {!connections.size && <p className="sky-empty">Aucun lien pour le moment.</p>}
        {extra.map(({key,c,x,y})=><Link className="sky-branch sky-indirect" key={key} to={follow(key)}
          style={{...colour(c),left:x/7.2+"%",top:y}} onPointerEnter={()=>setHover(key)}
          onPointerLeave={()=>setHover(null)} onFocus={()=>setHover(key)} onBlur={()=>setHover(null)}
          onClick={()=>{select(null);setHover(null);setMessage("");}}>
          <span className="sky-orb"><Rune name={c.rune??"correspondance"} size={22}/></span>
          <small>Niveau 2 · {c.hint}</small><b>{c.label}</b>
        </Link>)}
        {branches.map(({key,c,link,x,y})=>{
          const more = graph.get(key)!.size-1;
          return <div key={key} className={"sky-branch"+(highlight===key?" is-lit":"")+(link.documented?"":" is-theory")}
            style={{...colour(c),left:x/7.2+"%",top:y}}
            onPointerEnter={()=>setHover(key)} onPointerLeave={()=>setHover(null)}
            onFocus={()=>setHover(key)} onBlur={()=>setHover(null)}>
            <button className="inquiry-node" aria-pressed={selected===c} aria-haspopup={compact?"dialog":undefined}
              onClick={()=>toggle(key)} title={c.label}>
              <span className="sky-orb"><Rune name={c.rune ?? "correspondance"} size={24}/></span>
              <span><small>{c.hint}{link.theory && " · "+states[link.theory.status]}</small><b>{c.label}</b></span>
            </button>
            {more>0 && <Link className="sky-follow" to={follow(key)} aria-label={c.label+" · Explorer "+more+" autre"+(more>1?"s liens":" lien")}
              onClick={()=>{select(null);setHover(null);setMessage("");}}>
              <span className="sky-more">+</span>{more}<span className="sky-count"> autre{more>1?"s":""} lien{more>1?"s":""}</span> <span aria-hidden="true">→</span>
            </Link>}
          </div>;
        })}
      </div>
      </GraphViewport>
    </div>
    {!selected && <aside className="inquiry-notes">
      <h2><Rune name="secret" size={20}/> Mes hypothèses</h2>
      {![...connections.values()].some(link=>link.theory) && notebook!==undefined &&
        <div className="inquiry-empty">
          <Rune name="correspondance" size={40}/>
          <h3>Aucune piste ici</h3>
          <p>Choisis un lien pour l’annoter ou rapproche deux éléments avec « Relier à… ».</p>
        </div>}
      {notebook === undefined && <p role="status">Ouverture du carnet…</p>}
      {message && <p role="status">{message}</p>}
      {[...connections].map(([key,{theory:t}])=>t && <article key={t.id}>
        <small>{states[t.status]}</small>
        <h3>{nodes.get(key)!.label}</h3>
        <p>{t.text}</p>
        <button className="btn btn-small" onClick={()=>inspect(key,true)}>Modifier</button>
      </article>)}
      {theories.some(t=>t.from!==centre && t.to!==centre) && <details>
        <summary>Autres pistes</summary>
        {theories.filter(t=>t.from!==centre && t.to!==centre).map(t=><Link key={t.id} to={target(t.from)}>
          {nodes.get(t.from)!.label} · {nodes.get(t.to)!.label}
        </Link>)}
      </details>}
    </aside>}
    {picker && <LinkPicker title={picker==="centre" ? "Explorer depuis…" : "Relier « "+source.label+" » à…"}
      close={()=>setPicker(null)} options={options} detail={k=>{
        const link = connections.get(k);
        if (picker==="centre") return count(graph.get(k)!.size);
        if (shared.has(k)) return count(shared.get(k)!)+" en commun";
        return link?.theory ? "Modifier la piste" : link?.documented ? "Déjà lié" : "Nouveau lien";
      }} choose={key=>{
        if (picker==="link") inspect(key,true);
        else { setPicker(null); select(null); setMessage(""); setParams({centre:key,depuis:centre}); }
      }}/>}
    {selection && selected && <Relation key={centre+"|"+selection.key} path={path} centre={centre} inline={!compact} candidate={selected} begin={()=>select({...selection,edit:true})}
      name={source.label} destination={selection.key} label={selected.label}
      href={index.resolve(selected.ref,selected.label).to} edit={selection.edit}
      link={connections.get(selection.key)} ready={notebook!==undefined}
      close={(notice="")=>{select(null);setMessage(notice);}}/>}
  </section>;
}


function Relation({path,centre,name,destination,label,href,link,edit,ready,close,inline,begin,candidate}:{
  path:string; centre:string; name:string; destination:string; label:string; href?:string;
  inline:boolean; begin:()=>void; candidate:Candidate;
  link?:Connection; edit:boolean; ready:boolean; close:(notice?:string)=>void;
}) {
  const backend = useBackend();
  const existing = link?.theory;
  const editing = edit;
  const [original] = useState<Theory>(()=>existing ?? {from:centre,to:destination,id:newId(),text:"",status:"open"});
  const [draft,setDraft] = useState(original);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [confirm,setConfirm] = useState<"discard"|"delete"|null>(null);
  const cancel = () => {
    if (busy) return;
    if (confirm) setConfirm(null);
    else if (draft.text!==original.text || draft.status!==original.status) setConfirm("discard");
    else close();
  };
  const write = async (remove=false) => {
    if (busy || !ready) return;
    setBusy(true);
    try {
      await backend.modifyDoc<Notebook>(path, doc => ({
        theories:remove ? (doc?.theories ?? []).filter(t => t.id !== draft.id) : saveTheory(doc?.theories ?? [],draft),
      }));
      close(remove ? "Hypothèse supprimée." : "Hypothèse enregistrée.");
    } catch { setError("Enregistrement impossible. Vérifie ta connexion et si cette piste existe déjà."); }
    finally { setBusy(false); }
  };
  const action = existing ? "Modifier l’hypothèse" : "Ajouter une hypothèse";
  return <LinkDialog inline={inline} key={String(editing)} title={editing ? action : "Détail du lien"} close={cancel}>
    <div className="link-pair" style={colour(candidate)}>
      <small>{name}</small>
      <span>{link?.mentions==="both" ? "Mentions réciproques" : link?.mentions===centre ? "Mentionne" : link?.mentions ? "Mentionné dans" : link?.documented ? "Lien documenté" : "Hypothèse"}</span>
      <strong><Rune name={candidate.rune ?? "correspondance"} size={21}/>{label}</strong>
      {link?.reasons.filter(reason=>reason!=="Mention dans le texte").map(reason=><small key={reason}>{reason}</small>)}
    </div>
    {!editing ? <>
      {existing && <div className="link-note"><small>{states[existing.status]}</small><p>{existing.text}</p></div>}
      <div className="link-actions">
        {href && <Link className="btn" to={href}>{destination.startsWith("lieu:")?"Ouvrir la carte":"Ouvrir la fiche"}</Link>}
        <Link className="btn btn-primary" to={target(destination)+"&depuis="+encodeURIComponent(centre)} onClick={()=>close()}>Explorer ses liens</Link>
      </div>
      <button className="btn" disabled={!ready} onClick={begin}>{action}</button>
    </> : <form onSubmit={e=>{e.preventDefault();if (!confirm && draft.text.trim()) void write();}}>
      <label className="field">Mon hypothèse
        <textarea name="theory" rows={4} maxLength={1000} required disabled={busy || !!confirm} value={draft.text}
          placeholder="Quel indice relie ces deux éléments ?"
          onChange={e=>setDraft({...draft,text:e.target.value})}/>
      </label>
      <div className="link-types" role="group" aria-label="État de la piste">
        {(Object.keys(states) as Theory["status"][]).map(status=><button type="button" key={status}
          disabled={busy || !!confirm} aria-pressed={draft.status===status}
          onClick={()=>setDraft({...draft,status})}>{states[status]}</button>)}
      </div>
      {error && <p role="alert">{error}</p>}
      {confirm && <p role="alert">{confirm==="delete"?"Supprimer cette hypothèse ?":"Abandonner tes modifications ?"}</p>}
      <div className="link-actions">
        {confirm ? <button type="button" className="btn" disabled={busy}
          onClick={()=>confirm==="delete"?void write(true):close()}>{confirm==="delete"?"Confirmer la suppression":"Abandonner"}</button>
          : <button type="submit" className="btn btn-primary" disabled={busy || !ready || !draft.text.trim()}>Enregistrer</button>}
        <button type="button" className="btn" disabled={busy} onClick={cancel}>{confirm?"Revenir":"Annuler"}</button>
        {existing && !confirm && <button type="button" className="btn" disabled={busy} onClick={()=>setConfirm("delete")}>Supprimer</button>}
      </div>
    </form>}
  </LinkDialog>;
}
