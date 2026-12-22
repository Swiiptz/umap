import { FicheFields } from "./FicheFields";
import { EditToggle } from "../../ui/autosave";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, NavLink, useNavigate, useParams } from "react-router-dom";
import { useBackend } from "../../data/BackendProvider";
import { KINDS, chroniquePaths, kindOf, sortFiches, type Fiche, type FicheKind } from "../../data/chronique";
import { readMarksPath, type ReadMarks } from "../../data/news";
import { newId } from "../../data/places";
import { Rune } from "../../ui/runes";
import { PageFrame } from "../PageFrame";
import { FicheView } from "./FicheView";
import { Investigation } from "./Investigation";
import { LiveEditor } from "./LiveEditor";
import { Codex, DocumentWall, FactionGallery, Frieze, PeopleGallery, SearchResults, SeanceIndex } from "./Views";
import { KIND_LOOK, useChronique, useKeepInks, type Index } from "./useChronique";
import "./chronique.css";

type Tab = FicheKind | "table" | "enquete";

const NEW_LABEL: Record<FicheKind, string> = {
  seance: "Nouvelle séance",
  pnj: "Nouveau PNJ",
  faction: "Nouvelle faction",
  document: "Nouveau document",
  codex: "Nouvelle entrée",
  evenement: "Nouvel événement",
};

export function ChroniquePage() {
  const { kind, id } = useParams();
  const index = useChronique();
  useKeepInks();
  const [query, setQuery] = useState("");
  useEffect(() => setQuery(""), [id,kind]);
  const tab = (kind ?? "") as Tab;
  const tabs = useRef<HTMLElement>(null);
  const markAllRead = useReadMarks(index, tab, id);
  useEffect(() => {
    // rangée défilante sur téléphone : l'onglet ouvert revient au centre
    const nav = tabs.current, active = nav?.querySelector<HTMLElement>(".active");
    if (nav && active && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2 });
  }, [tab, index.news.size]);
  const fresh = (k: FicheKind) => index.fiches.filter((f) => kindOf(f.data) === k && index.news.has(f.id)).length;
  if (tab !== "table" && tab !== "enquete" && !KINDS.some((k) => k.id === tab)) return <Navigate to="/chronique/seance" replace />;

  return (
    <PageFrame sphere="temps" title="Chronique" className="chronique" actions={tab !== "enquete" && <>
      <input className="chq-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Chercher" aria-label="Chercher dans la chronique" />
      {!id && tab !== "table" && tab !== "seance" && index.loaded && <NewButton key={tab} index={index} kind={tab} />}
    </>}>
      <div className="chq-bar">
        <nav ref={tabs} className="chq-tabs" aria-label="Parties de la chronique">
          {KINDS.map((k) => (
            <NavLink key={k.id} to={`/chronique/${k.id}`} className="chq-tab" style={{ ["--tone" as string]: KIND_LOOK[k.id].tone }} onClick={() => setQuery("")}>
              <Rune name={KIND_LOOK[k.id].rune} size={18} className="chq-tab-rune" />
              {k.plural}
              {fresh(k.id) > 0 && <span className="chq-tab-new num" aria-label={`${fresh(k.id)} à découvrir`}>{fresh(k.id)}</span>}
            </NavLink>
          ))}
          <NavLink to="/chronique/enquete" className="chq-tab" style={{ ["--tone" as string]: "var(--s-correspondance)" }} onClick={() => setQuery("")}>
            <Rune name="correspondance" size={18} className="chq-tab-rune" />
            Enquête
          </NavLink>
          <NavLink to="/chronique/table" className="chq-tab" style={{ ["--tone" as string]: KIND_LOOK.table.tone }} onClick={() => setQuery("")}>
            <Rune name={KIND_LOOK.table.rune} size={18} className="chq-tab-rune" />
            <span>Notes<span className="chq-tab-long"> de la table</span></span>
          </NavLink>
        </nav>
        {index.news.size > 0 && <button type="button" className="chq-read-all" onClick={markAllRead}>Tout marquer comme lu</button>}
      </div>

      {query.trim() ? (
        <div onClick={e => { if ((e.target as Element).closest("a")) setQuery(""); }}><SearchResults index={index} query={query} /></div>
      ) : !index.loaded ? (
        <p className="chq-quiet">Ouverture de la chronique…</p>
      ) : tab === "enquete" ? (
        <Investigation index={index} key={index.uid} />
      ) : tab === "table" ? (
        <TablePage index={index} />
      ) : tab === "seance" ? (
        <Journal index={index} id={id} />
      ) : id ? (
        <FicheStage index={index} kind={tab} id={id} />
      ) : (
        <KindIndex index={index} kind={tab} />
      )}
    </PageFrame>
  );
}

/** Pose la référence à la première visite, puis retient chaque fiche ouverte. Un échec laisse seulement la marque affichée. */
function useReadMarks(index: Index, tab: Tab, id?: string) {
  const backend = useBackend();
  const { uid, marks, loaded, news } = index;
  const path = readMarksPath(uid);
  const reset = () => void backend.setDoc<ReadMarks>(path, { since: Date.now(), seen: [] }).catch(() => {});
  useEffect(() => {
    if (loaded && marks === null) void backend.setDoc<ReadMarks>(path, { since: Date.now(), seen: [] }).catch(() => {});
  }, [backend, path, loaded, marks]);
  // sur grand écran, l'onglet Séances ouvre d'office la dernière
  const wide = matchMedia("(min-width: 900px)").matches;
  const open = id ?? (tab === "seance" && wide ? sortFiches(index.fiches.filter((f) => kindOf(f.data) === "seance")).at(-1)?.id : undefined);
  const unread = open && news.has(open) ? open : null;
  useEffect(() => {
    if (unread) void backend.modifyDoc<ReadMarks>(path, (m) => ({ seen: [...new Set([...(m?.seen ?? []), unread])] })).catch(() => {});
  }, [backend, path, unread]);
  return reset;
}

function NewButton({ index, kind }: { index: Index; kind: FicheKind }) {
  const [creating, setCreating] = useState(false);
  return (
    <>
      <button type="button" className="btn chq-new" onClick={() => setCreating(true)}>
        <Rune name={KIND_LOOK[kind].rune} size={16} />
        {NEW_LABEL[kind]}
      </button>
      {creating && <NewFiche key={kind} index={index} kind={kind} close={() => setCreating(false)} />}
    </>
  );
}

function NewFiche({ index, kind, close }: { index: Index; kind: FicheKind; close(): void }) {
  const backend = useBackend();
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const [error,setError] = useState(false);
  const [busy,setBusy] = useState(false);
  const [draft,setDraft] = useState<Fiche>(() => {
    const data: Fiche = { kind, createdBy:index.uid, hidden:index.isMj, body:"", title:"" };
    if (kind === "seance") {
      const sessions = sortFiches(index.fiches.filter(f => kindOf(f.data) === "seance"));
      const last = sessions.at(-1)?.data;
      data.number = (last?.number ?? 0) + 1;
      if (last?.season) data.season = last.season;
      const d = new Date();
      data.date = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    }
    return data;
  });
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    el.querySelector("input")?.focus();
    return () => el.close();
  }, []);
  const create = async () => {
    if (!draft.title?.trim() || busy) return;
    setBusy(true);
    const id = newId();
    try {
      await backend.setDoc(chroniquePaths.fiche(id), { ...draft, title:draft.title.trim(), createdAt:Date.now() });
      close();
      navigate(`/chronique/${kind}/${id}`, {state:{ fresh:true }});
    } catch { setBusy(false); setError(true); }
  };
  return <dialog className="chq-create" aria-labelledby="create-title" ref={dialog} onCancel={close}>
    <form onSubmit={e => { e.preventDefault(); void create(); }}>
      <h2 id="create-title"><Rune name={KIND_LOOK[kind].rune} color={KIND_LOOK[kind].tone}/>{NEW_LABEL[kind]}</h2>
      <div className="chq-settings"><FicheFields index={index} data={draft} creating onChange={patch => setDraft(prev => ({...prev,...patch}))} /></div>
      {error && <p role="alert">Impossible d’enregistrer cette fiche.</p>}
      <footer>
        {!index.isMj && <p>Visible par toute la table.</p>}
        <button type="button" className="btn" onClick={close}>Annuler</button>
        <button type="submit" className="btn btn-primary" disabled={busy || !draft.title?.trim()}>Créer et rédiger</button>
      </footer>
    </form>
  </dialog>;
}

/** Séances : l'index par saison à gauche, la page de journal à droite. */
function Journal({ index, id }: { index: Index; id?: string }) {
  const seances = sortFiches(index.fiches.filter((f) => kindOf(f.data) === "seance"));
  const shown = id ? index.byId.get(id) : seances.at(-1);
  return (
    <div className={`chq-split${id ? " has-fiche" : ""}`}>
      <aside className="chq-index" aria-label="Séances">
        <NewButton index={index} kind="seance" />
        <SeanceIndex index={index} current={shown?.id} />
      </aside>
      <div className="chq-stage">{shown ? <FicheView key={shown.id} fiche={shown} index={index} back={{ to: "/chronique/seance", label: "Séances" }} /> : id ? <Missing /> : null}</div>
    </div>
  );
}

function KindIndex({ index, kind }: { index: Index; kind: FicheKind }) {
  const meta = KINDS.find((k) => k.id === kind)!;
  return (
    <section className={`chq-board is-${kind}`} aria-label={meta.plural}>
      {kind === "evenement" && <Frieze index={index} />}
      {kind === "pnj" && <PeopleGallery index={index} />}
      {kind === "faction" && <FactionGallery index={index} />}
      {kind === "document" && <DocumentWall index={index} />}
      {kind === "codex" && <Codex index={index} />}
    </section>
  );
}

function FicheStage({ index, kind, id }: { index: Index; kind: FicheKind; id: string }) {
  const f = index.byId.get(id);
  const meta = KINDS.find((k) => k.id === kind)!;
  return <div className="chq-solo">{f ? <FicheView key={f.id} fiche={f} index={index} back={{ to: `/chronique/${kind}`, label: meta.plural }} /> : <Missing />}</div>;
}

function Missing() {
  return (
    <div className="chq-void">
      <Rune name="verrouille" size={28} />
      <p>Cette fiche n'existe pas, ou elle ne t'a pas encore été révélée.</p>
      <Link to="/chronique/seance" className="btn">
        Revenir aux séances
      </Link>
    </div>
  );
}

/** Notes de la table : une page commune, écrite par tout le monde en direct. */
function TablePage({ index }: { index: Index }) {
  const [editing, setEditing] = useState(false);
  return (
    <article className="chq-fiche is-table" style={{ ["--tone" as string]: KIND_LOOK.table.tone }}>
      <header className="chq-head">
        <div className="chq-head-text">
          <h2 className="chq-table-title">Notes de la table</h2>
        </div>
        <EditToggle editing={editing} onChange={setEditing} />
      </header>
      {editing && <div className="chq-writing"><h3>Carnet commun</h3><small>Visible par la table · @ pour lier une fiche · Glisse les blocs pour les réordonner</small></div>}
      <LiveEditor editing={editing} docKey={chroniquePaths.tableDoc} me={index.me} candidates={index.candidates} resolve={index.resolve} colorOf={index.colorOf} nameOf={index.nameOf} placeholder="Pistes, théories, questions…" />
    </article>
  );
}
