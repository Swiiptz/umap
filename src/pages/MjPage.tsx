import { useState } from "react";
import { Link } from "react-router-dom";
import { useBackend, useDoc } from "../data/BackendProvider";
import { useCollection, useMaps } from "../data/usePlaces";
import { isVisible, REALMS, changeDiscovery, realmById, UNLOCK_CODES, type Discoveries, type Realm } from "../data/cosmology";
import { revealEntry, sceneKey, type Scene } from "../data/scene";
import { ficheVisible, kindLabel, kindOf, ficheTitle, sortFiches, fold, type Fiche } from "../data/chronique";
import { useSession } from "../auth/SessionProvider";
import type { DocSnapshot } from "../data/backend";
import { GM_UID } from "../config";
import { awardXp } from "../data/experience";
import { HEALTH_LEVELS, readHealth, xpTotals, type Character } from "../rules/m20";
import { Rune } from "../ui/runes";
import { PageFrame } from "./PageFrame";
import { ROLLS, type RollBook } from "../data/rolls";
import { RollList } from "../ui/RollList";
import { MapGlyph } from "../ui/PinGlyph";
import { STRATA } from "../proto/AtlasPanels";
import "./mj.css";

export function MjPage() {
  const backend = useBackend();
  const characters = useCollection<Character>("characters")?.filter(c => c.id !== GM_UID);
  const journal = useCollection<Fiche>("journal");
  const [reset, setReset] = useState(false);
  const [reward, setReward] = useState(1);
  const [reason, setReason] = useState("");
  const [forWhom, setForWhom] = useState("");
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");
  const all = forWhom === "*";
  const recipients = characters?.filter(c => all || c.id === forWhom).map(c => c.id) ?? [];
  const name = characters?.find(p => p.id === forWhom)?.data.identity?.name;
  const last = sortFiches((journal ?? []).filter(f => kindOf(f.data) === "seance")).at(-1);
  const preparing = (journal ?? []).filter(f => f.data.hidden);

  const grant = async () => {
    if (!recipients.length || pending || !reason.trim() || !Number.isInteger(reward) || reward < 1) return;
    setPending(true);
    const entry = { delta: reward, at: Date.now(), note: reason.trim(), category: "Séance" };
    try {
      await awardXp(backend, recipients, [entry]);
      setStatus(all ? `${reward} XP par joueur · ${recipients.length} fiches créditées.` : `${reward} XP accordés à ${name || "ce personnage"}.`);
      setForWhom("");
      setReason("");
    } catch { setStatus("Échec de l’attribution des XP."); }
    finally { setPending(false); }
  };

  return <PageFrame sphere="prime" title="Tableau de bord MJ" className="collection-page">
    <SessionBoard journal={journal ?? []} characters={characters ?? []}/>
    <div className="gm-live"><PlayerStrip characters={characters}/><TableRolls/></div>
    <div className="gm-tools">
      <section className="panel">
        <h2><Rune name="temps" />Accorder de l’expérience</h2>
        <form className="gm-reward" onSubmit={e => { e.preventDefault(); void grant(); }}>
          <label className="field"><span className="field-label">Personnage</span>
            <select value={forWhom} required onChange={e => setForWhom(e.target.value)}>
              <option value="">Choisir les destinataires</option>
              <option value="*" disabled={!characters?.length}>Tous les joueurs ({characters?.length ?? 0})</option>
              {characters?.map(c => <option value={c.id} key={c.id}>{c.data.identity?.name || "Sans nom"}</option>)}
            </select>
          </label>
          <label className="field"><span className="field-label">XP</span>
            <input value={reward || ""} type="number" min={1} required onChange={e => setReward(Number(e.target.value))} />
          </label>
          <label className="field"><span className="field-label">Motif</span>
            <input required placeholder={last ? ficheTitle(last.data) : "Fin de séance"} value={reason} onChange={e => setReason(e.target.value)} />
          </label>
          <button type="submit" className="btn btn-primary" disabled={pending || !recipients.length || !reason.trim() || reward < 1}>Accorder {reward} XP{all && ` à chacun des ${recipients.length} joueurs`}</button>
        </form>
        {status && <p role="status">{status}</p>}
      </section>
      <section className="panel">
        <h2><Rune name="carnet"/>Préparation de séance</h2>
        {last && <Link to={`/chronique/seance/${last.id}`}>{ficheTitle(last.data)}</Link>}
        <p className="list-meta">{preparing.length ? "En préparation" : "Aucune fiche cachée."}</p>
        {preparing.map(({id,data}) => <Link key={id} to={`/chronique/${kindOf(data)}/${id}`}>{kindLabel(kindOf(data))} · {ficheTitle(data)}</Link>)}
        <Link className="btn btn-small" to="/chronique">Ouvrir la chronique</Link>
      </section>
    </div>
    <DiscoveryList/>
    {backend.kind === "mock" && "resetDemo" in backend && <details className="gm-reset">
      <summary>Données de démonstration</summary>
      <p>Cette action efface les modifications locales de la démo.</p>
      {reset ? <>
        <button type="button" className="btn" onClick={() => setReset(false)}>Annuler</button>
        <button type="button" className="btn" onClick={() => {
          if (typeof backend.resetDemo === "function") backend.resetDemo();
          setStatus(""); setReset(false);
        }}>Confirmer la réinitialisation</button>
      </> : <button className="btn" type="button" onClick={() => setReset(true)}>Réinitialiser la démo</button>}
    </details>}
  </PageFrame>;
}

/** Une ligne par personnage : ce que le MJ regarde pendant la scène. */
function PlayerStrip({ characters }: { characters?: DocSnapshot<Character>[] }) {
  return <section className="panel gm-players">
    <h2><Rune name="assemblee"/>Joueurs</h2>
    {!characters ? <p role="status">Chargement des fiches…</p> : !characters.length ? <p className="list-meta">Aucune fiche pour l’instant.</p> :
    <ul>{characters.map(({id,data:c}) => {
      const wounds = readHealth(c.health).filter(Boolean).length;
      const willpower = c.willpower ?? 5;
      return <li key={id}><Link to={`/personnages/${id}`}>
        <span className="gm-player-name">{c.identity?.name || "Sans nom"}<small className={wounds ? "is-wounded" : ""}>{wounds ? HEALTH_LEVELS[wounds - 1].label : "Indemne"}</small></span>
        <dl>
          <div><dt>Volonté</dt><dd>{Math.max(0,willpower - (c.willpowerSpent ?? 0))}/{willpower}</dd></div>
          <div className="is-quint"><dt>Quint.</dt><dd>{c.quintessence ?? 0}</dd></div>
          <div className="is-paradox"><dt>Paradoxe</dt><dd>{c.paradox ?? 0}</dd></div>
          <div><dt>XP</dt><dd>{xpTotals(c).available}</dd></div>
        </dl>
      </Link></li>;
    })}</ul>}
  </section>;
}

function TableRolls() {
  const books = useCollection<RollBook>(ROLLS);
  return <section className="panel gm-rolls">
    <h2><Rune name="entropie"/>Derniers jets</h2>
    <RollList books={books} max={5}/>
  </section>;
}

function DiscoveryList() {
  const backend = useBackend();
  const doc = useDoc<Discoveries>("shared/unlocked");
  const [query, setQuery] = useState("");
  const [message,setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState<string[]>([]);
  const list = new Set(doc?.list ?? ["earth"]);
  const set = async (r: Realm, open: boolean) => {
    setBusy(true);
    try {
      await changeDiscovery(backend, r, open);
      setMessage(`${r.name} · ${open ? "révélé à la table" : "caché aux joueurs"}`);
    } catch { setMessage("Impossible de mettre à jour le royaume."); }
    finally { setBusy(false); }
  };
  const searching = !!query.trim();
  const found = REALMS.filter(r => fold([r.name,r.group,r.subtitle].join(" ")).includes(fold(query.trim())));
  const row = (r: Realm) => {
    const open = isVisible(r,list);
    const parent = r.parent && !list.has(r.parent) ? realmById.get(r.parent) : null;
    const code = Object.keys(UNLOCK_CODES).find(k => UNLOCK_CODES[k] === r.id);
    return <li key={r.id}>
      <Link to="/" state={{ realm: r.id, preview: true }}>
        <Rune name={r.rune} color={r.accent} />
        <span>{r.name}<small>{parent ? `Révéler d’abord ${parent.name}` : code ? `Code · ${code}` : r.group}</small></span>
      </Link>
      {r.id === "earth" ? <span className="list-meta">Point de départ</span> :
        <button type="button" aria-label={`${open ? "Masquer" : "Révéler"} ${r.name}`}
          className="btn btn-small" disabled={!!parent || busy || doc === undefined} onClick={() => void set(r,!open)}>
          <Rune name={open ? "decouvert" : "secret"} size={16}/>{open ? "Masquer" : "Révéler"}
        </button>}
    </li>;
  };
  return <section className="panel gm-discoveries">
    <h2><Rune name="decouvert"/>Royaumes révélés · {REALMS.filter(r => isVisible(r,list)).length}/{REALMS.length}</h2>
    <div className="directory-tools">
      <label className="field"><span className="field-label">Trouver un royaume</span>
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Nom, strate ou Sphère…"/></label>
      <Link to="/" state={{ preview: true }} className="btn btn-small"><Rune name="sceau" size={18}/>Aperçu 3D</Link>
    </div>
    <p className="list-meta" role="status">{message || "Un royaume caché masque aussi ses sous-royaumes. Les codes ouvrent les royaumes pour toute la table."}</p>
    {STRATA.map(({id,label}) => {
      const realms = found.filter(r => r.strate === id);
      if (!id || !realms.length) return null;
      const open = searching || opened.includes(id);
      return <div className="gm-strate" key={id}>
        <button type="button" aria-expanded={open} disabled={searching} onClick={() => setOpened(all => open ? all.filter(k => k !== id) : [...all,id])}>
          {label}<span className="num">{realms.filter(r => isVisible(r,list)).length}/{realms.length}</span>
        </button>
        {open && <ul className="gm-realms">{realms.map(row)}</ul>}
      </div>;
    })}
    {!found.length && <p>Aucun royaume trouvé.</p>}
  </section>;
}

function SessionBoard({journal, characters}: {
  journal: DocSnapshot<Fiche>[];
  characters: DocSnapshot<Character>[];
}) {
  const backend = useBackend();
  const {user} = useSession();
  const {maps} = useMaps();
  const storage = `umbra-scene-${backend.kind}-${user.uid}`;
  const scenePath = sceneKey(user.uid);
  const scene = useDoc<Scene>(scenePath);
  const [preview,setPreview] = useState("");
  const [legacy] = useState<string[]>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(storage) ?? "[]");
      return Array.isArray(raw) ? raw.filter(k => typeof k === "string") : [];
    } catch { return []; }
  });
  const pins = scene?.pins ?? legacy;
  const [audienceIds,setAudienceIds] = useState<string[]>([]);
  const [confirm,setConfirm] = useState("");
  const [busy,setBusy] = useState(false);
  const [status,setStatus] = useState("");
  const options = [
    ...maps.map(m => ({to:"/lieux/"+m.key, kind:"Lieu", name:m.name, fiche:null})),
    ...journal.map(f => ({to:`/chronique/${kindOf(f.data)}/${f.id}`, kind:kindLabel(kindOf(f.data)), name:ficheTitle(f.data), fiche:f})),
  ];
  const [query,setQuery] = useState("");
  const found = options.filter(o => !pins.includes(o.to) && fold(o.kind+" "+o.name).includes(fold(query.trim())));
  const add = (to:string) => { setQuery(""); void change(to,true); };
  const change = async (key:string,attach:boolean) => {
    setBusy(true);
    setConfirm("");
    setStatus("");
    try {
      await backend.modifyDoc<Scene>(scenePath,current=>{
        const before=current?.pins ?? legacy;
        return {pins:attach ? [...new Set([...before,key])] : before.filter(k=>k!==key)};
      });
    } catch { setStatus("Échec de la synchronisation de la scène."); }
    finally { setBusy(false); }
  };
  const publish = async (fiche: DocSnapshot<Fiche>) => {
    setBusy(true);
    try {
      await revealEntry(backend,user.uid,fiche,audienceIds);
      setStatus(ficheTitle(fiche.data)+" · Révélé");
    } catch { setStatus("Révélation impossible. Vérifie la fiche et ses destinataires."); }
    finally { setBusy(false); setConfirm(""); }
  };
  return <section className="panel gm-scene">
    <h2><Rune name="jalon"/> Scène en cours</h2>
    <div className="gm-scene-add">
      <label className="field"><span className="field-label">Ajouter un lieu ou une fiche</span>
        <input type="search" value={query} placeholder="Nom ou type : lettre, PNJ, Édimbourg…" autoComplete="off" onChange={e => setQuery(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Escape") setQuery("");
            if (e.key === "Enter" && found[0] && !busy) { e.preventDefault(); add(found[0].to); }
          }}/>
      </label>
      {query.trim() && <ul aria-label="Résultats">
        {found.slice(0,8).map(o => <li key={o.to}><button type="button" disabled={busy} onClick={() => add(o.to)}>
          <span>{o.name}<small>{o.kind}{o.fiche?.data.hidden ? " · Caché" : ""}</small></span><MapGlyph name="plus" size={16}/>
        </button></li>)}
        {!found.length && <li className="list-meta">Rien ne correspond, ou c’est déjà dans la scène.</li>}
        {found.length > 8 && <li className="list-meta">{found.length - 8} autres résultats. Précise la recherche.</li>}
      </ul>}
    </div>
    {!pins.some(k => options.some(o => o.to === k)) && <p className="list-meta">Ajoute ici ce qui sert à la scène : tu pourras l’ouvrir ou le révéler d’un geste.</p>}
    {legacy.length>0 && !scene?.pins && <button className="btn btn-small" disabled={busy || scene===undefined}
      onClick={()=>void change(legacy[0],true)}>Synchroniser les épingles locales</button>}
    {pins.map(key => {
      const item = options.find(o => o.to === key);
      if (!item) return null;
      const f = item.fiche;
      const audience = f?.data.only?.length ? f.data.only.map(id => characters.find(c => c.id === id)?.data.identity?.name || "Personnage inconnu").join(", ") : "Toute la table";
      return <div className="gm-scene-row" key={key}>
        <Link to={key}>{item.name}<small>{item.kind}{f?.data.hidden ? " · Caché aux joueurs" : ""}</small></Link>
        {f?.data.hidden && (confirm === JSON.stringify([key,audience,f.data.only,f.data.updatedAt,f.data.title]) ? <>
          <div className="gm-targets" role="group" aria-label="Destinataires de la révélation">
            <button type="button" className="btn btn-small" disabled={busy} aria-pressed={!audienceIds.length}
              onClick={()=>setAudienceIds([])}>Toute la table</button>
            {characters.map(c=><button type="button" className="btn btn-small" key={c.id}
              disabled={busy || (audienceIds.length===1 && audienceIds.includes(c.id))}
              aria-pressed={audienceIds.includes(c.id)}
              onClick={()=>setAudienceIds(ids=>ids.includes(c.id)?ids.filter(uid=>uid!==c.id):[...ids,c.id])}>
              {c.data.identity?.name || "Sans nom"}
            </button>)}
          </div>
          <button type="button" className="btn btn-small" disabled={busy || audienceIds.some(uid=>!characters.some(c=>c.id===uid))} onClick={() => void publish(f)}>Confirmer la révélation</button>
          <button type="button" className="btn btn-small" disabled={busy} onClick={() => setConfirm("")}>Annuler</button>
        </> : <button type="button" className="btn btn-small" disabled={busy} onClick={() => {setAudienceIds(f.data.only??[]);setConfirm(JSON.stringify([key,audience,f.data.only,f.data.updatedAt,f.data.title]));}}>Révéler…</button>)}
        <button type="button" className="btn btn-small" disabled={busy} onClick={() => void change(key,false)}>Retirer</button>
      </div>;
    })}
    {status && <p role="status">{status}</p>}
    <details className="gm-history">
      <summary>Visibilité et révélations ({scene?.history?.length??0})</summary>
      <label className="field">Voir les accès de
        <select value={preview} onChange={e=>setPreview(e.target.value)}>
          <option value="">Tous les destinataires</option>
          {characters.map(c=><option key={c.id} value={c.id}>{c.data.identity?.name || "Sans nom"}</option>)}
        </select>
      </label>
      {preview && <details><summary>Fiches visibles actuellement</summary>
        {journal.filter(f=>ficheVisible(f.data,false,preview)).map(f=><p key={f.id}>{ficheTitle(f.data)}</p>)}
      </details>}
      <h3>Dernières révélations de la scène</h3>
      {!scene?.history?.some(h=>!preview || !h.only.length || h.only.includes(preview)) && <p>Aucune révélation enregistrée.</p>}
      {scene?.history?.filter(h=>!preview || !h.only.length || h.only.includes(preview)).map(h=>{
        const f=journal.find(item=>item.id===h.id);
        return <article key={h.id+h.at}>
          <small>{new Date(h.at).toLocaleString("fr-FR")}</small>
          <strong>{f ? ficheTitle(f.data) : "Fiche supprimée"}</strong>
          <span>{h.only.length?h.only.map(uid=>characters.find(c=>c.id===uid)?.data.identity?.name??"Inconnu").join(", "):"Toute la table"}</span>
        </article>;
      })}
    </details>
  </section>;
}
