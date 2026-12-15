import { useState } from "react";
import { Link } from "react-router-dom";
import { useBackend, useDoc } from "../data/BackendProvider";
import { useCollection } from "../data/usePlaces";
import { isVisible, REALMS, changeDiscovery, realmById, UNLOCK_CODES, type Discoveries, type Realm } from "../data/cosmology";
import { kindLabel, kindOf, ficheTitle, sortFiches, fold, type Fiche } from "../data/chronique";
import { GM_UID } from "../config";
import { awardXp } from "../data/experience";
import type { Character } from "../rules/m20";
import { Rune } from "../ui/runes";
import { PageFrame } from "./PageFrame";
import { CharacterList } from "./SectionPages";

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
    <CharacterList characters={characters}/>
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

function DiscoveryList() {
  const backend = useBackend();
  const doc = useDoc<Discoveries>("shared/unlocked");
  const [query, setQuery] = useState("");
  const [message,setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const list = new Set(doc?.list ?? ["earth"]);
  const set = async (r: Realm, open: boolean) => {
    setBusy(true);
    try {
      await changeDiscovery(backend, r, open);
      setMessage(`${r.name} · ${open ? "révélé à la table" : "caché aux joueurs"}`);
    } catch { setMessage("Impossible de mettre à jour le royaume."); }
    finally { setBusy(false); }
  };
  const results = REALMS.filter(r => fold([r.name,r.group,r.subtitle].join(" ")).includes(fold(query.trim())));
  return <section className="panel gm-discoveries">
    <h2><Rune name="decouvert"/>Royaumes révélés · {REALMS.filter(r => isVisible(r,list)).length}/{REALMS.length}</h2>
    <div className="directory-tools">
      <label className="field"><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Nom, strate ou Sphère…" aria-label="Filtrer les royaumes"/></label>
      <Link to="/" state={{ preview: true }} className="btn btn-small"><Rune name="sceau" size={18}/>Aperçu 3D</Link>
    </div>
    <p className="list-meta" role="status">{message || "Un royaume caché masque aussi ses sous-royaumes. Les codes ouvrent les royaumes pour toute la table."}</p>
    <ul className="gm-realms">
      {results.map(r => {
        const open = isVisible(r,list);
        const parent = r.parent && !list.has(r.parent) ? realmById.get(r.parent) : null;
        const code = Object.keys(UNLOCK_CODES).find(k => UNLOCK_CODES[k] === r.id);
        return <li key={r.id}>
          <Link to="/" state={{ realm: r.id, preview: true }}>
            <Rune name={r.rune} color={r.accent} />
            <span>{r.name}<small>{parent ? `Révéler d’abord ${parent.name}` : code || r.group}</small></span>
          </Link>
          {r.id === "earth" ? <span className="list-meta">Point de départ</span> :
            <button type="button" aria-label={`${open ? "Masquer" : "Révéler"} ${r.name}`}
              className="btn btn-small" disabled={!!parent || busy || doc === undefined} onClick={() => void set(r,!open)}>
              <Rune name={open ? "decouvert" : "secret"} size={16}/>{open ? "Masquer" : "Révéler"}
            </button>}
        </li>;
      })}
      {!results.length && <li>Aucun royaume trouvé.</li>}
    </ul>
  </section>;
}
