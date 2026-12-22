import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSession } from "../auth/SessionProvider";
import { useBackend, useDoc } from "../data/BackendProvider";
import { useMaps } from "../data/usePlaces";
import { RealmMaps } from "./map/RealmMaps";
import { changeDiscovery, isVisible, REALMS, realmById, UNLOCK_CODES, type Discoveries, type Realm, type Strate } from "../data/cosmology";
import { RealmSheet, StrataNav } from "../proto/AtlasPanels";
import { MapGlyph } from "../ui/PinGlyph";
import { Rune } from "../ui/runes";
import { AutoText } from "../ui/autosave";
import { fold } from "../data/chronique";
import "./atlas.css";

const Cosmos = lazy(() => import("../proto/Cosmos"));
const all = new Set(REALMS.map(r => r.id));

/** Même si WebGL est indisponible, l'index, le récit et les cartes restent accessibles. */
class SceneBoundary extends Component<{ children: ReactNode; onError(): void }> {
  state = { error: false };
  static getDerivedStateFromError() { return { error: true }; }
  componentDidCatch() { this.props.onError(); }
  render() {
    return this.state.error ? <p className="atlas-failed">La vue 3D est indisponible. Choisis un royaume dans la liste pour ouvrir ses cartes.</p> : this.props.children;
  }
}

function RealmStory({ realm, isMj }: { realm: Realm; isMj: boolean }) {
  const path = `realms/${realm.id}/info/recit`;
  const story = useDoc<{ text?: string }>(path);
  const backend = useBackend();
  if (story === undefined || (!isMj && !story?.text)) return null;
  return <details className="realm-story">
    <summary>Récit du royaume</summary>
    {isMj ? <AutoText readFirst label="Récit partagé" value={story?.text ?? ""} placeholder="Décris ce que la table sait de ce royaume."
      onSave={text => backend.setDoc(path, { text }, { merge: true })} /> : <p>{story?.text}</p>}
  </details>;
}

export function AtlasPage() {
  const backend = useBackend();
  const {user,role} = useSession();
  const isMj = role === "mj";
  const doc = useDoc<Discoveries>("shared/unlocked");
  const unlocked = useMemo(() => new Set(doc?.list ?? ["earth"]), [doc]);
  const back = (useLocation().state as { realm?: string; preview?: boolean } | null);
  const demo = backend.kind === "mock";
  const [preview, setPreview] = useState(() => {
    if (!isMj) return false;
    if (back?.preview) return true;
    try { return demo && sessionStorage.getItem("umbra-preview") !== "off"; }
    catch { return demo; }
  });
  const switchPreview = () => {
    if (demo) {
      try { sessionStorage.setItem("umbra-preview",preview ? "off" : "on"); }
      catch { /* La démo fonctionne aussi sans stockage local. */ }
    }
    setPreview(!preview);
    select(null);
    setFocus(null);
  };
  const [selected, setSelected] = useState<string | null>(back?.realm ?? null);
  const [focus, setFocus] = useState<Strate | null>(null);
  const [reveal, setReveal] = useState<{ id: string; at: number } | null>(null);
  const [directory, setDirectory] = useState(false);
  const [query, setQuery] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [recenter, setRecenter] = useState(0);
  const [zoom, setZoom] = useState<{ factor: number }>();
  const [still, setStill] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const visible = isMj && preview ? all : unlocked;
  const realms = useMemo(() => REALMS.filter(r => isVisible(r, visible)), [visible]);
  const realm = realms.find(r => r.id === selected);
  const overlay = useRef<HTMLDivElement>(null);
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setStill(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (doc === undefined) return;
    const before = seen.current;
    seen.current = unlocked;
    if (!before) return;
    const fresh = [...unlocked].filter(id => !before.has(id));
    if (!fresh.length) return;
    const id = fresh[fresh.length - 1];
    setReveal({ id, at: performance.now() });
  }, [doc, unlocked]);
  useEffect(() => {
    if (!reveal) return;
    const timer = setTimeout(() => setReveal(null), 6500);
    return () => clearTimeout(timer);
  }, [reveal]);

  const select = (id: string | null) => {
    setSelected(id);
    setDirectory(false);
    setQuery("");
    setMessage("");
  };

  const discover = async (target: Realm | undefined) => {
    if (!target) { setMessage("Code inconnu. Vérifie le mot donné par le MJ."); return; }
    setPending(true);
    try {
      if (!isVisible(target, unlocked)) await changeDiscovery(backend, target, true);
      select(target.id);
      setCode("");
    } catch {
      setMessage("Impossible de révéler ce royaume. Vérifie son accès avec le MJ.");
    } finally { setPending(false); }
  };
  const results = realms.filter(r => fold([r.name,r.subtitle,r.group].join(" ")).includes(fold(query.trim())));
  const activeFocus = focus && realms.some(r => r.strate === focus) ? focus : null;
  const earthOnly = realms.length === 1 && realms[0].id === "earth";
  const { maps, loaded } = useMaps();
  const start = loaded && earthOnly && maps.find(m => m.key === "edinburgh" && m.realm === "earth");
  const fresh = reveal && realms.find(r => r.id === reveal.id);
  return (
    <div className={`proto proto-gravure atlas${realm ? " inspecting" : ""}`}>
      <h1 className="visually-hidden">Atlas de l'Umbra</h1>
      <SceneBoundary onError={() => setDirectory(true)}>
        <Suspense fallback={<div className="proto-loading">Ouverture de l’Umbra…</div>}>
          <Cosmos memory={"umbra-atlas-"+backend.kind+"-"+user.uid+"-"+preview} earthOnly={earthOnly} skin="gravure" unlocked={visible} reveal={reveal} selected={realm?.id ?? null} onSelect={select} overlay={overlay}
            focus={activeFocus} still={still} recenter={recenter} zoom={zoom} />
        </Suspense>
      </SceneBoundary>
      <div ref={overlay} className="proto-overlay" />
      <div className="atlas-index">
        <div className="atlas-toolbar">
          <button type="button" className="btn" aria-expanded={directory} onClick={() => {setDirectory(!directory); setMessage("");}}>
            <Rune name="carnet" size={19}/>Royaumes <span>{realms.length}</span>
          </button>
          {isMj && <button type="button" className="btn" aria-pressed={preview} title="Voir tous les royaumes sans les révéler"
            onClick={switchPreview}>
            <MapGlyph name={preview ? "masque" : "oeil"}/> {preview ? "Vue campagne" : demo ? "Tout voir" : "Aperçu MJ"}
          </button>}
        </div>
        {directory && <section aria-label="Index des royaumes" className="atlas-directory" onKeyDown={e => {
          if (e.key === "Escape") setDirectory(false);
        }}>
          <input type="search" autoFocus aria-label="Rechercher un royaume" placeholder="Rechercher un royaume…" value={query} onChange={e => setQuery(e.target.value)}/>
          <ul>
            {results.map(r => <li key={r.id}>
              <button type="button" onClick={() => select(r.id)} style={{ ["--realm" as string]: r.accent }}>
                <Rune name={r.rune} size={22} />
                <span>{r.name}<small>{r.parent ? realmById.get(r.parent)?.name : r.group}</small></span>
                {!isVisible(r,unlocked) && <Rune name="secret" label="Caché" size={17} />}
              </button>
            </li>)}
            {!results.length && <li>Aucun royaume trouvé.</li>}
          </ul>
          {!isMj && <form onSubmit={e => {
            e.preventDefault();
            const key = code.trim().toUpperCase();
            void discover(realmById.get(UNLOCK_CODES[key]));
          }}>
            <label htmlFor="discovery-code">Code de découverte</label>
            <input id="discovery-code" placeholder="Code du MJ" required value={code} onChange={e => setCode(e.target.value)} />
            <button type="submit" className="btn btn-small" disabled={pending || !code.trim()}>Révéler</button>
          </form>}
          {message && <p role="alert">{message}</p>}
        </section>}
      </div>
      <div className="atlas-tools">
        <button title="Zoomer" aria-label="Zoomer" onClick={() => setZoom({factor: .78})}><MapGlyph name="plus" /></button>
        <button title="Dézoomer" aria-label="Dézoomer" onClick={() => setZoom({factor: 1/.78})}><MapGlyph name="moins" /></button>
        <button title="Recentrer" aria-label="Recentrer" onClick={() => { select(null); setFocus(null); setRecenter(n => n+1); }}><MapGlyph name="recentrer" /></button>
        <button title={still ? "Activer les animations" : "Suspendre les animations"} aria-label={still ? "Activer les animations" : "Suspendre les animations"}
          onClick={() => setStill(!still)}>
          <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d={still ? "M5 3v14l11-7z" : "M5 3h3v14H5zM12 3h3v14h-3z"}/></svg>
        </button>
      </div>
      {start && !realm && !directory && !activeFocus && !fresh && (
        <Link viewTransition className="atlas-start" to={`/lieux/${start.key}`}>
          <MapGlyph name="carte" size={20} /> Explorer {start.name}
        </Link>
      )}
      {fresh && !directory && !realm && <div className="atlas-discovered" role="status"><Rune name={fresh.rune} /><button type="button" onClick={() => select(fresh.id)}>Explorer {fresh.name}</button></div>}
      {!realm && <p className="fly-hint atlas-hint">
        <kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> se déplacer · <kbd>R</kbd>/<kbd>F</kbd> monter ou descendre · glisser pour tourner
      </p>}
      <StrataNav focus={activeFocus} unlocked={visible} discoveredOnly={!preview} onFocus={f => {
        select(null);
        setFocus(f);
        setRecenter(n => n+1);
      }} />
      {realm && !directory && <RealmSheet
        key={realm.id} realm={realm} onClose={() => select(null)}
        actions={<>
          {isMj && preview && !isVisible(realm,unlocked) && <div className="realm-admin">
            <span className="realm-private"><Rune name="secret" size={17}/> Aperçu privé</span>
            {realm.parent && !unlocked.has(realm.parent) ?
              <button className="btn btn-small" type="button" onClick={() => select(realm.parent!)}>Voir le royaume parent</button>
              : <button type="button" className="btn btn-small" disabled={pending} onClick={() => void discover(realm)}>Révéler à la table</button>}
            {message && <p role="alert">{message}</p>}
          </div>}
          <RealmStory realm={realm} isMj={isMj}/>
          <RealmMaps realm={realm}/>
        </>}
      />}
    </div>
  );
}
