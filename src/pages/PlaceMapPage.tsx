import { useMapView } from "./map/useMapView";
import { placeNames } from "./map/placeNames";
import { Ambience } from "./map/Ambience";
import { fold } from "../data/chronique";
import { Component, type ReactNode, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { useSession } from "../auth/SessionProvider";
import { useBackend, useDoc } from "../data/BackendProvider";
import { REALMS, isVisible } from "../data/cosmology";
import { MODEL_GROUPS, MODELS, modelById, modelFootprint, modelPreview, type ModelGroup } from "../data/models3d";
import {
  PLANES, type Plane, COLOR_NAME,
  HIGHLIGHT_COLORS,
  HIGHLIGHT_WIDTHS,
  PIN_COLORS,
  PIN_ICON_LABEL,
  childMaps,
  isBuiltinMap,
  isRevealed,
  mapAncestors,
  mapAndDescendants,
  mapTree,
  mapImage, mapTransition, groupOffset,
  newId,
  paths,
  pinIcon,
  pionColor,
  pionInitials,
  seenBy,
  strokePath,
  thin,
  toggleFavorite,
  type CustomMaps,
  type Favorites,
  type MapAccess,
  type MapOpen,
  type Fog,
  type Pin,
  type PinIcon,
  type Pion,
  type Spotlight,
  type PlaceMap,
  type PlaceNotes,
  type Stroke,
} from "../data/places";
import { useCollection, useMaps } from "../data/usePlaces";
import { AutoText } from "../ui/autosave";
import { InChronicle } from "./chronique/InChronicle";
import { MapGlyph, PinGlyph, type UiGlyph } from "../ui/PinGlyph";
import { AddMapForm, ParentSelect, PinForm, ZoneForm, type CharacterChoice, type LinkTarget, type ZoneDraft } from "./map/MapForms";
import type { PlacedModel } from "./map/ModelLayer";
import "./place-map.css";

class ModelBoundary extends Component<{ children: ReactNode; onError(): void },{ failed:boolean }> {
  state = {failed:false};
  static getDerivedStateFromError() { return {failed:true}; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

const ModelLayer = lazy(() => import("./map/ModelLayer"));

type PanelTab = "lieu" | "points" | "notes" | "mj";
type Mode = "groupe" | "explorer" | "pion" | "point" | "texte" | "modele" | "surligner" | "gomme" | "zone" | "brume";
type Scope = "shared" | "private";
type Layer = "traits" | "zones" | "textes" | "modeles" | "prives";
interface Item {
  key: string;
  id: string;
  scope: Scope;
  data: Pin;
}
type Change = { path: string; next: object | null; prev: object | null };
/** Une étape d'annulation : les documents à remettre dans leur état d'avant (null = à supprimer). */
type UndoStep = { path: string; prev: object | null }[];

const TOOLS: {
  mode: Mode;
  label: string;
  glyph: UiGlyph;
  key: string;
  mj?: boolean;
}[] = [
  { mode: "explorer", label: "Explorer", glyph: "explorer", key: "V" },
  { mode: "pion", label: "Placer un pion", glyph: "pion", key: "J" },
  { mode: "point", label: "Placer un point", glyph: "point", key: "P" },
  { mode: "texte", label: "Écrire sur la carte", glyph: "texte", key: "T" },
  { mode: "modele", label: "Poser un modèle 3D", glyph: "modele", key: "M" },
  { mode: "surligner", label: "Surligner", glyph: "surligner", key: "S" },
  { mode: "gomme", label: "Gomme", glyph: "gomme", key: "G" },
  { mode: "groupe", label: "Sélection multiple", glyph: "recentrer", key: "C", mj: true },
  { mode: "zone", label: "Tracer une zone", glyph: "zone", key: "Z", mj: true },
  { mode: "brume", label: "Brouillard", glyph: "brume", key: "B", mj: true },
];
const LAYERS: { id: Layer; label: string }[] = [
  { id: "modeles", label: "Modèles 3D" },
  { id: "textes", label: "Textes" },
  { id: "zones", label: "Zones" },
  { id: "traits", label: "Traits" },
  { id: "prives", label: "Mes points privés" },
];
const FOG_WIDTHS = [40, 90, 160];
/** Points et pions vivent dans la carte, comme les modèles 3D : leur marque (28 px) couvre environ 24 pixels d'image… */
const PIN_WORLD = 24 / 28;
/** …sans descendre sous 24 pixels d'écran, pour rester cliquables en vue d'ensemble. */
const PIN_MIN_SCREEN = 24 / 28;
const WIDTH_LABEL = ["Fin", "Moyen", "Épais"];
const toggleIn = <T,>(set: Set<T>, v: T) => (set.has(v) ? new Set([...set].filter((x) => x !== v)) : new Set([...set, v]));

export function PlaceMapPage() {
  const { place } = useParams();
  const { maps, all, loaded } = useMaps();
  const map = maps.find((m) => m.key === place);
  if (!loaded) return <p className="sheet-state">Ouverture de la carte…</p>;
  if (!map) {
    // le lieu existe mais n'est pas (encore) ouvert à ce personnage
    if (all.some((m) => m.key === place))
      return (
        <div className="pm-sealed">
          <MapGlyph name="prive" size={28} />
          <h1>Lieu scellé</h1>
          <p>Ton personnage n'a pas encore accès à ce lieu.</p>
          <Link to="/lieux" className="btn">
            Retour aux lieux
          </Link>
        </div>
      );
    return <Navigate to="/lieux" replace />;
  }
  return <PlaceMapView key={map.key} map={map} maps={maps} />;
}

/** Le point est-il dans le polygone ? (lancer de rayon) */
const insidePolygon = (p: { x: number; y: number }, pts: { x: number; y: number }[]) => {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i];
    const b = pts[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return pts.length >= 3 && inside;
};

/** Centre approximatif d'une zone (moyenne des sommets), où se pose son nom. */
const centroid = (pts: { x: number; y: number }[]): [number, number] => [pts.reduce((a, p) => a + p.x, 0) / pts.length, pts.reduce((a, p) => a + p.y, 0) / pts.length];

function PlaceMapView({ map, maps }: { map: PlaceMap; maps: PlaceMap[] }) {
  const backend = useBackend();
  const navigate = useNavigate();
  const { user, role } = useSession();
  const isMj = role === "mj";
  const W = map.width;
  const H = map.height;

  const sharedPins = useCollection<Pin>(paths.pins(map.key));
  const strokes = useCollection<Stroke>(paths.strokes(map.key)) ?? [];
  const description = useDoc<{ text?: string; ambience?: string }>(paths.description(map.key));
  const notes = useDoc<PlaceNotes>(paths.notes(user.uid, map.key));
  const favorites = useDoc<Favorites>(paths.favorites(user.uid));
  const fog = useDoc<Fog>(paths.fog(map.key));
  const unlocked = useDoc<{ list?: string[] }>("shared/unlocked");
  const custom = useDoc<CustomMaps>(paths.customMaps);
  const access = useDoc<MapAccess>(paths.mapAccess);
  const characters = useCollection<{ identity?: { name?: string } }>(isMj ? "characters" : null);
  const myCharacter = useDoc<{ identity?: { name?: string } }>(isMj ? null : `characters/${user.uid}`);
  const pions = useCollection<Pion>(paths.pions);
  /** MJ : ce que pose l'outil Pion, un PNJ ou le pion d'un personnage. */
  const [pionChoice, setPionChoice] = useState<string>("npc");

  const [adjust, setAdjust] = useState<Adjustment | null>(null);
  const [selection, setSelection] = useState<string[]>([]);
  const [frame, setFrame] = useState<{x:number;y:number;w:number;h:number} | null>(null);
  const [relocating, setRelocating] = useState(false);
  const [groupPending, setGroupPending] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [hoverModel, setHoverModel] = useState<string | null>(null);
  const [imageState, setImageState] = useState<"loading" | "ready" | "failed">("loading");
  const [mode, setMode] = useState<Mode>("explorer");
  // sur petit écran, la palette se replie une fois le modèle choisi pour laisser voir la carte
  const [paletteOpen, setPaletteOpen] = useState(true);
  const [hlColor, setHlColor] = useState(HIGHLIGHT_COLORS[0]);
  const [hlWidth, setHlWidth] = useState(HIGHLIGHT_WIDTHS[1]);
  const [fogWidth, setFogWidth] = useState(FOG_WIDTHS[1]);
  const [modelGroup, setModelGroup] = useState<ModelGroup>("Ville moderne");
  const [modelChoice, setModelChoice] = useState(MODELS[0].id);
  const [modelSearch,setModelSearch] = useState("");
  const [modelAngle,setModelAngle] = useState(0);
  const [modelSize,setModelSize] = useState(1);
  const [flatModels,setFlatModels] = useState(false);
  useEffect(() => {
    const network = (navigator as Navigator & {connection?: {saveData?: boolean; effectiveType?: string}}).connection;
    if (mode !== "modele" || !paletteOpen || flatModels || modelSearch.trim() ||
        network?.saveData || network?.effectiveType?.includes("2g")) return;
    // Limiter la spéculation à la première rangée, après stabilisation de la famille.
    let active = true;
    const timer = setTimeout(() => {
      void import("./map/ModelLayer").then(({preloadModels}) => {
        if (active) preloadModels(MODELS.filter(m => m.group === modelGroup).slice(0,4).map(m => m.id));
      }).catch(() => { /* Le rendu normal dispose de son propre repli. */ });
    },400);
    return () => { active = false; clearTimeout(timer); };
  },[mode,paletteOpen,flatModels,modelSearch,modelGroup]);
  const [cursor,setCursor] = useState<{x:number;y:number} | null>(null);
  const cursorFrame = useRef(0);
  useEffect(() => {
    setCursor(null);
    return () => cancelAnimationFrame(cursorFrame.current);
  }, [mode,paletteOpen]);
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<{
    item: Item | null;
    pin: Pin;
  } | null>(null);
  const [zoneEdit, setZoneEdit] = useState<{
    id: string | null;
    points: { x: number; y: number }[];
    draft: ZoneDraft;
  } | null>(null);
  const [zoneDraft, setZoneDraft] = useState<{ x: number; y: number }[]>([]);
  const [drag, setDrag] = useState<{
    key: string;
    x: number;
    y: number;
  } | null>(null);
  const [draft, setDraft] = useState<Stroke | null>(null);
  const [fogDraft, setFogDraft] = useState<{ x: number; y: number }[] | null>(null);
  const [hiddenIcons, setHiddenIcons] = useState<Set<PinIcon>>(new Set());
  const [plane,setPlane] = useState<Plane|null>(null);
  const [hiddenLayers, setHiddenLayers] = useState<Set<Layer>>(new Set());
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [beacon, setBeacon] = useState<{ x: number; y: number; at: number } | null>(null);
  const [undo, setUndo] = useState<UndoStep[]>([]);
  const [confirm, setConfirm] = useState<"erase" | "fog" | "map" | null>(null);
  // nouvelle carte rangée dans celle-ci ; `from` : le modèle qui y mènera (« Créer l'intérieur »)
  const [tab, setTab] = useState<PanelTab>("lieu");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [addingMap, setAddingMap] = useState<{
    name: string;
    from: Item | null;
  } | null>(null);

  // ---------------------------------------------------------------- écritures annulables
  const fail = useCallback((p: Promise<unknown>, message: string) => {
    setError("");
    p.catch(() => setError(message));
  }, []);
  const commit = useCallback(
    (changes: Change[], message: string) => {
      if (!changes.length) return;
      setUndo((u) => [...u.slice(-49), changes.map(({ path, prev }) => ({ path, prev }))]);
      fail(Promise.all(changes.map((c) => (c.next ? backend.setDoc(c.path, c.next) : backend.deleteDoc(c.path)))), message);
    },
    [backend, fail],
  );
  const undoLast = useCallback(() => {
    const step = undo[undo.length - 1];
    if (!step) return;
    setUndo(undo.slice(0, -1));
    const restored = step.find(change => change.path.startsWith(paths.pins(map.key)+"/"))?.prev as Pin | null;
    if (restored) setBeacon({x:restored.x,y:restored.y,at:Date.now()});
    fail(Promise.all([...step].reverse().map((c) => (c.prev ? backend.setDoc(c.path, c.prev) : backend.deleteDoc(c.path)))), "L'annulation n'a pas abouti.");
  }, [undo, backend, fail, map.key]);

  // ---------------------------------------------------------------- éléments de la carte
  const items: Item[] = useMemo(() => {
    const shared = (sharedPins ?? []).map((p) => ({
      key: `s:${p.id}`,
      id: p.id,
      scope: "shared" as Scope,
      data: p.data,
    }));
    const mine = Object.entries(notes?.pins ?? {}).map(([id, data]) => ({
      key: `p:${id}`,
      id,
      scope: "private" as Scope,
      data,
    }));
    return [...shared, ...mine];
  }, [sharedPins, notes]);

  const visible = useMemo(
    () =>
      items.filter(({ data, scope }) => {
        if (data.hidden && !isMj) return false;
        if (!isMj && !seenBy(data.only, user.uid)) return false;
        if (!isMj && scope !== "private" && (fog === undefined || !isRevealed(fog, data.x * W, data.y * H))) return false;
        if (scope === "private" && hiddenLayers.has("prives")) return false;
        if (data.kind === "label") return !hiddenLayers.has("textes");
        if (data.kind === "model") return !hiddenLayers.has("modeles");
        if (plane && !(data.planes?.length ? data.planes.includes(plane) : plane==="Physique")) return false;
        return !hiddenIcons.has(pinIcon(data.icon));
      }),
    [items, isMj, fog, W, H, hiddenIcons, hiddenLayers,user.uid,plane],
  );
  useEffect(() => {
    setSelection([]);
    setFrame(null);
    setRelocating(false);
    if (mode === "groupe") setSelected(null);
  }, [mode]);
  const group = visible.filter(i => isMj && i.scope === "shared" && selection.includes(i.key));
  const transformGroup = async (target?: {x:number;y:number}) => {
    if (groupPending || !group.length || !isMj) return;
    const entries = new Map(group.map(i => [paths.pin(map.key,i.id),i.data]));
    const points = group.map(i => i.data);
    const delta = target ? groupOffset(points,target) : null;
    const step: UndoStep = [];
    setGroupPending(true);
    setError("");
    try {
      await backend.modifyDoc<Pin>([...entries.keys()], (data,path) => {
        const original = entries.get(path);
        if (!data || !original || original.x !== data.x || original.y !== data.y)
          throw new Error("La sélection a changé.");
        step.push({path,prev:data});
        return { ...(delta ? {x:data.x+delta.x,y:data.y+delta.y} : {hidden:true}),
          updatedBy:user.email, updatedAt:Date.now() };
      });
      setUndo(u => [...u.slice(-49),step.slice(-entries.size)]);
      setSelection([]);
      setRelocating(false);
    } catch { setError("Impossible de modifier le groupe. Vérifie la sélection."); }
    finally { setGroupPending(false); }
  };
  const pins = visible.filter((i) => !i.data.kind || i.data.kind === "pin");
  const labels = visible.filter((i) => i.data.kind === "label");
  const models = visible.filter((i) => i.data.kind === "model");
  const zones = strokes.filter((s) => s.data.kind === "zone" && (isMj || (!s.data.hidden && seenBy(s.data.only, user.uid))) && !hiddenLayers.has("zones"));
  // MJ : les personnages, pour choisir à qui révéler un élément
  const characterChoices: CharacterChoice[] = (characters ?? []).map((c) => ({ id: c.id, name: c.data.identity?.name || c.id }));
  const audienceOf = (only?: string[]) => (only?.length ? only.map((id) => characterChoices.find((c) => c.id === id)?.name ?? id).join(", ") : null);
  const lines = strokes.filter((s) => s.data.kind !== "zone" && !hiddenLayers.has("traits"));
  const selectedItem = visible.find((i) => i.key === selected);
  // pions de cette carte. Un joueur ne voit ni les PNJ cachés ni ceux restés dans le brouillard
  const here = (pions ?? []).filter(({ data }) => data.map === map.key && (isMj || !data.npc || (fog !== undefined && !data.hidden && isRevealed(fog, data.x * W, data.y * H))));
  const selectedPion = here.find((p) => `pion:${p.id}` === selected);
  const myPion = pions?.find((p) => p.id === user.uid);

  // l'éclat de révélation : un élément qui apparaît pendant qu'un joueur regarde la carte
  const seen = useRef<Set<string> | null>(null);
  const [revealing, setRevealing] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (sharedPins === undefined || fog === undefined) return;
    const now = new Set(visible.map((i) => i.key));
    const before = seen.current;
    seen.current = now;
    if (!before || isMj) return;
    const fresh = [...now].filter((k) => !before.has(k) && k.startsWith("s:"));
    if (!fresh.length) return;
    setRevealing(new Set(fresh));
  }, [visible, sharedPins, fog, isMj]);
  useEffect(() => {
    if (!revealing.size) return;
    const timer = setTimeout(() => setRevealing(new Set()), 2200);
    return () => clearTimeout(timer);
  }, [revealing]);

  // ---------------------------------------------------------------- vue : déplacer et zoomer
  const viewport = useRef<HTMLDivElement>(null);
  const { view, setView, stop } = useMapView();
  // échelle propre des points et des pions dans la carte, et celle qui garde leurs noms lisibles à taille fixe
  const pinK = Math.max(PIN_WORLD, PIN_MIN_SCREEN / view.s);
  const nameK = 1 / (pinK * view.s);
  const [box, setBox] = useState({ w: 1, h: 1 });
  const fit = useRef(1);
  const touched = useRef(false);
  const memory = "umbra-map-"+backend.kind+"-"+user.uid+"-"+map.key;
  const lastView = useRef(view);
  useLayoutEffect(()=>{lastView.current=view;},[view]);
  /** Ajuste la carte à la zone visible, en laissant la place du rail d'outils. */
  const recenter = useCallback((ease = false) => {
    const el = viewport.current;
    if (!el || el.clientWidth < 2) return;
    const narrow = el.clientWidth < 700 || window.matchMedia("(max-width: 900px)").matches;
    const inset = narrow ? { l: 8, r: 8, t: 8, b: 64 } : { l: 64, r: 16, t: 16, b: 16 };
    const w = el.clientWidth - inset.l - inset.r;
    const h = el.clientHeight - inset.t - inset.b;
    const s = Math.min(w / W, h / H);
    fit.current = s;
    setView({ s, x: inset.l + (w - W * s) / 2, y: inset.t + (h - H * s) / 2 }, ease);
  }, [W, H, setView]);
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    recenter();
    try {
      const v=JSON.parse(localStorage.getItem(memory)??"null");
      if(v && v.W===W && v.H===H && [v.x,v.y,v.zoom].every(Number.isFinite) && v.zoom>0 && v.zoom<1000) {
        const s=fit.current*v.zoom;
        touched.current=true;
        setView({s,x:el.clientWidth/2-v.x*s,y:el.clientHeight/2-v.y*s});
      }
    } catch { /* Stockage local indisponible. */ }
    const remember=()=>{
      try {
        if(!touched.current) {localStorage.removeItem(memory);return;}
        const {x,y,s}=lastView.current;
        if(el.clientWidth && el.clientHeight) localStorage.setItem(memory,JSON.stringify({W,H,x:(el.clientWidth/2-x)/s,y:(el.clientHeight/2-y)/s,zoom:s/fit.current}));
      } catch { /* Stockage local indisponible. */ }
    };
    window.addEventListener("pagehide",remember);
    const ro = new ResizeObserver(() => {
      setBox({ w: el.clientWidth, h: el.clientHeight });
      // tant que personne n'a bougé la carte, elle reste ajustée à la zone
      if (!touched.current) recenter();
    });
    ro.observe(el);
    return () => {remember();window.removeEventListener("pagehide",remember);ro.disconnect();};
  }, [recenter,memory,W,H,setView]);

  // arrivée par un passage : la carte s'ouvre centrée sur le passage qui ramène d'où l'on vient
  const location = useLocation();
  const arrived = useRef(false);
  useEffect(() => {
    const from = (location.state as { from?: string } | null)?.from;
    const el = viewport.current;
    if (arrived.current || !from || !el || sharedPins === undefined || fog === undefined || notes === undefined) return;
    arrived.current = true;
    const target = visible.find((i) => i.data.link?.map === from);
    if (!target) return;
    const s = fit.current * 2.5;
    touched.current = true;
    setView({
      s,
      x: el.clientWidth / 2 - target.data.x * W * s,
      y: el.clientHeight / 2 - target.data.y * H * s,
    });
    setBeacon({x:target.data.x,y:target.data.y,at:Date.now()});
    setSelected(target.key);
  }, [location.state, sharedPins, fog, notes, visible, setView, W, H]);

  // le MJ montre un lieu à la table : la vue se centre dessus, avec un signal qui s'éteint
  const lastFocus = useRef(0);
  useEffect(() => {
    const f = (location.state as { focus?: Spotlight } | null)?.focus;
    const el = viewport.current;
    if (!f || f.map !== map.key || f.at <= lastFocus.current || !el || sharedPins === undefined || fog === undefined || notes === undefined) return;
    lastFocus.current = f.at;
    touched.current = true;
    const s = fit.current * f.zoom;
    setView({ s, x: el.clientWidth / 2 - f.x * W * s, y: el.clientHeight / 2 - f.y * H * s });
    if (f.item && (visible.some((i) => i.key === f.item) || f.item.startsWith("pion:"))) setSelected(f.item);
    setBeacon({ x: f.x, y: f.y, at: f.at });
  }, [location.state, sharedPins, fog, notes, visible, setView, W, H, map.key]);
  useEffect(() => {
    if (!beacon) return;
    const t = setTimeout(() => setBeacon(null), 3200);
    return () => clearTimeout(t);
  }, [beacon]);

  /**
   * Pendant un geste, la carte est une seule couche que le navigateur étire (fluide) ;
   * dès qu'il s'arrête, elle redevient une page ordinaire, redessinée nette à la nouvelle échelle.
   */
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const moving = () => {
    const el = viewport.current;
    if (!el) return;
    el.classList.add("is-moving");
    clearTimeout(settle.current);
    settle.current = setTimeout(() => el.classList.remove("is-moving"), 160);
  };
  const zoomAt = useCallback((factor: number, cx: number, cy: number, ease = true) => {
    touched.current = true;
    moving();
    setView((v) => {
      // au-delà de 4 pixels d'écran par pixel d'image, l'image n'a plus rien à montrer
      const max = Math.max(fit.current * 3, 4);
      const s = Math.min(max, Math.max(fit.current * 0.8, v.s * factor));
      const k = s / v.s;
      return { s, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k };
    }, ease);
  }, [setView]);
  const zoomCenter = (f: number) => zoomAt(f, (viewport.current?.clientWidth ?? 0) / 2, (viewport.current?.clientHeight ?? 0) / 2);

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const toImage = (clientX: number, clientY: number) => {
    const r = viewport.current!.getBoundingClientRect();
    return {
      x: (clientX - r.left - view.x) / view.s,
      y: (clientY - r.top - view.y) / view.s,
    };
  };
  const clampRel = (p: { x: number; y: number }) => ({
    x: Math.min(1, Math.max(0, p.x / W)),
    y: Math.min(1, Math.max(0, p.y / H)),
  });

  // ---------------------------------------------------------------- créations et modifications
  const savePin = useCallback(
    (item: Item | null, pin: Pin, toPrivate: boolean, extra: Change[] = []) => {
      const id = item?.id ?? newId();
      const data: Pin = {
        ...pin,
        updatedBy: user.email,
        createdBy: pin.createdBy ?? user.email,
      };
      const changes: Change[] = [];
      const notesPath = paths.notes(user.uid, map.key);
      const baseNotes: PlaceNotes = notes ?? {};
      let privPins = { ...(baseNotes.pins ?? {}) };
      // un élément qui change de portée quitte son ancien emplacement
      if (item?.scope === "shared" && toPrivate)
        changes.push({
          path: paths.pin(map.key, id),
          next: null,
          prev: item.data,
        });
      if (item?.scope === "private" && !toPrivate) delete privPins[id];
      if (toPrivate) privPins = { ...privPins, [id]: data };
      if (toPrivate || item?.scope === "private")
        changes.push({
          path: notesPath,
          next: { ...baseNotes, pins: privPins, updatedAt: Date.now() },
          prev: notes ?? null,
        });
      if (!toPrivate)
        changes.push({
          path: paths.pin(map.key, id),
          next: { ...data, updatedAt: Date.now() },
          prev: item?.scope === "shared" ? item.data : null,
        });
      changes.push(...extra);
      commit(changes, "L'élément n'a pas pu être enregistré.");
      return `${toPrivate ? "p" : "s"}:${id}`;
    },
    [commit, map.key, notes, user.email, user.uid],
  );
  const deleteItem = useCallback(
    (item: Item) => {
      if (item.scope === "shared") commit([{ path: paths.pin(map.key, item.id), next: null, prev: item.data }], "L'élément n'a pas pu être supprimé.");
      else {
        const rest = { ...(notes?.pins ?? {}) };
        delete rest[item.id];
        commit(
          [
            {
              path: paths.notes(user.uid, map.key),
              next: { ...notes, pins: rest },
              prev: notes ?? null,
            },
          ],
          "L'élément n'a pas pu être supprimé.",
        );
      }
      setSelected(null);
    },
    [commit, map.key, notes, user.uid],
  );
  /** Supprime un passage et, sur la carte d'arrivée, les passages qui ramènent ici (une seule étape d'annulation). */
  const deleteWithReturn = (item: Item) => {
    const dest = item.data.link?.map;
    if (!dest || item.scope !== "shared") return deleteItem(item);
    setSelected(null);
    fail(
      backend.listCollection<Pin>(paths.pins(dest)).then((docs) =>
        commit(
          [
            { path: paths.pin(map.key, item.id), next: null, prev: item.data },
            ...docs.filter((d) => d.data.link?.map === map.key).map((d) => ({ path: paths.pin(dest, d.id), next: null, prev: d.data })),
          ],
          "Le passage n'a pas pu être supprimé.",
        ),
      ),
      "Le passage n'a pas pu être supprimé.",
    );
  };
  const updateItem = (item: Item, patch: Partial<Pin>) => savePin(item, { ...item.data, ...patch }, item.scope === "private");

  // ---------------------------------------------------------------- arbre des cartes
  const customList = custom?.list ?? [];
  const setCustomList = (list: PlaceMap[]): Change => ({
    path: paths.customMaps,
    next: { ...(custom ?? {}), list },
    prev: custom ?? null,
  });
  /** Range une carte (Firestore refuse les champs `undefined` : sans parente, le champ disparaît). */
  const withParent = (m: PlaceMap, parent?: string): PlaceMap => {
    const { parent: _old, ...rest } = m;
    return parent ? { ...rest, parent } : rest;
  };
  /** À qui une carte est ouverte ; `null` retire la règle (ouverte à tous). */
  const setOpen = (key: string, open: MapOpen | null): Change => {
    const next = { ...(access?.open ?? {}) };
    if (open === null) delete next[key];
    else next[key] = open;
    return {
      path: paths.mapAccess,
      next: { ...(access ?? {}), open: next },
      prev: access ?? null,
    };
  };
  const openHere: MapOpen = access?.open?.[map.key] ?? "all";
  const toggleOpen = (uid: string | "all") => {
    let next: MapOpen;
    if (uid === "all") next = openHere === "all" ? [] : "all";
    else {
      const list = openHere === "all" ? [] : openHere;
      next = list.includes(uid) ? list.filter((x) => x !== uid) : [...list, uid];
    }
    commit([setOpen(map.key, next)], "L'accès n'a pas pu être changé.");
  };
  /** Le passage retour : même apparence, posé au centre de la carte d'arrivée (le MJ le déplace ensuite). */
  const returnPassage = (pin: Pin, dest: string, at = { x: 0.5, y: 0.5 }): Change => {
    const back: Pin = {
      ...pin,
      name: map.name,
      x: at.x,
      y: at.y,
      link: { map: map.key },
      notes: "",
      tags: [],
      createdBy: user.email,
      updatedBy: user.email,
    };
    delete back.revealedAt;
    return { path: paths.pin(dest, newId()), next: back, prev: null };
  };
  const ancestors = mapAncestors(maps, map);
  const inner = childMaps(maps, map.key).sort((a, b) => a.name.localeCompare(b.name, "fr"));
  const blocked = mapAndDescendants(maps, map.key);
  const parentChoices = mapTree(maps, map.realm).map(({ map: m, depth }) => ({
    key: m.key,
    label: m.name,
    depth,
  }));

  const closeZone = (points: { x: number; y: number }[]) => {
    setZoneDraft([]);
    if (points.length >= 3)
      setZoneEdit({
        id: null,
        points,
        draft: { name: "", color: PIN_COLORS[3] },
      });
  };

  // ---------------------------------------------------------------- gestes sur la carte
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  // tracé en cours (surligneur ou pinceau de brouillard) : une référence, pour ne rien perdre d'un geste rapide
  const stroke = useRef<{
    kind: "line" | "fog";
    points: { x: number; y: number }[];
  } | null>(null);
  const setStroke = (v: typeof stroke.current) => {
    stroke.current = v;
    if (!v) {
      setDraft(null);
      setFogDraft(null);
    } else if (v.kind === "line") setDraft({ color: hlColor, width: hlWidth, points: v.points });
    else setFogDraft(v.points);
  };
  const gesture = useRef<{
    moved: boolean;
    startX: number;
    startY: number;
    pinch?: number;
    time?: number;
    velocity?: { x: number; y: number };
  } | null>(null);

  /** La zone (la plus récente) qui contient ce point de l'image. */
  const zoneAt = (p: { x: number; y: number }) => [...zones].reverse().find((z) => insidePolygon(p, z.data.points ?? []));
  const openZone = (id: string, data: Stroke) =>
    setZoneEdit({
      id,
      points: data.points ?? [],
      draft: { name: data.name ?? "", color: data.color, hidden: data.hidden, ...(data.only ? { only: data.only } : {}) },
    });

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest(".pm-item")) return;
    stop();
    viewport.current?.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      setFrame(null);
      const [a, b] = [...pointers.current.values()];
      gesture.current = {
        moved: true,
        startX: 0,
        startY: 0,
        pinch: Math.hypot(a.x - b.x, a.y - b.y),
      };
      setStroke(null);
      return;
    }
    gesture.current = { time: e.timeStamp, moved: false, startX: e.clientX, startY: e.clientY };
    const p = toImage(e.clientX, e.clientY);
    if (mode === "surligner") setStroke({ kind: "line", points: [p] });
    if (mode === "brume") setStroke({ kind: "fog", points: [p] });
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (mode === "modele" && !paletteOpen && e.pointerType !== "touch") {
      const rect = e.currentTarget.getBoundingClientRect();
      const p = { x: e.clientX-rect.left, y:e.clientY-rect.top };
      const blocked = (e.target as Element).closest(".pm-item") || e.buttons;
      cancelAnimationFrame(cursorFrame.current);
      cursorFrame.current = requestAnimationFrame(() => setCursor(blocked ? null : p));
    }
    const prev = pointers.current.get(e.pointerId);
    if (!prev || !gesture.current) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (g.pinch && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const r = viewport.current!.getBoundingClientRect();
      zoomAt(d / g.pinch, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, false);
      g.pinch = d;
      return;
    }
    if (Math.hypot(e.clientX - g.startX, e.clientY - g.startY) > 4) g.moved = true;
    if (mode === "groupe" && !g.pinch) {
      const a = toImage(g.startX,g.startY), b = toImage(e.clientX,e.clientY);
      setFrame({x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(b.x-a.x),h:Math.abs(b.y-a.y)});
      return;
    }
    if (stroke.current) {
      setStroke({
        ...stroke.current,
        points: [...stroke.current.points, toImage(e.clientX, e.clientY)],
      });
      return;
    }
    touched.current = true;
    moving();
    if (!g.pinch && g.time !== undefined) {
      const dt = Math.max(8, e.timeStamp - g.time);
      g.velocity = { x: (e.clientX-prev.x)/dt, y: (e.clientY-prev.y)/dt };
      g.time = e.timeStamp;
    }
    setView((v) => ({
      ...v,
      x: v.x + e.clientX - prev.x,
      y: v.y + e.clientY - prev.y,
    }));
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (pointers.current.size > 0) return;
    gesture.current = null;
    if (mode === "groupe" && isMj && g && !g.pinch) {
      setFrame(null);
      if (groupPending) return;
      const a = toImage(g.startX,g.startY), b = toImage(e.clientX,e.clientY);
      if (relocating) { void transformGroup(clampRel(b)); return; }
      const pad = g.moved ? 0 : 14/view.s;
      const found = visible.filter(i => i.scope === "shared" &&
        i.data.x*W >= Math.min(a.x,b.x)-pad && i.data.x*W <= Math.max(a.x,b.x)+pad &&
        i.data.y*H >= Math.min(a.y,b.y)-pad && i.data.y*H <= Math.max(a.y,b.y)+pad);
      if (g.moved) setSelection(found.map(i => i.key));
      else if (found.length) setSelection(prev => prev.includes(found[0].key) ? prev.filter(k => k !== found[0].key) : [...prev,found[0].key]);
      else setSelection([]);
      return;
    }
    const done = stroke.current;
    if (done?.kind === "line") {
      setStroke(null);
      const points = thin(done.points, 2);
      if (points.length > 1)
        commit(
          [
            {
              path: paths.stroke(map.key, newId()),
              next: {
                color: hlColor,
                width: hlWidth,
                points,
                createdBy: user.email,
                createdAt: Date.now(),
              },
              prev: null,
            },
          ],
          "Le trait n'a pas pu être enregistré.",
        );
      return;
    }
    if (done?.kind === "fog") {
      const pts = thin(done.points, fogWidth / 6);
      setStroke(null);
      const next: Fog = {
        enabled: fog?.enabled ?? true,
        reveals: [...(fog?.reveals ?? []), { w: fogWidth, p: pts.flatMap((p) => [p.x, p.y]) }],
      };
      commit([{ path: paths.fog(map.key), next, prev: fog ?? null }], "Le brouillard n'a pas pu être enregistré.");
      return;
    }
    if (g?.moved && g.velocity && g.time !== undefined && e.timeStamp-g.time < 65 &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const { x, y } = g.velocity;
      const travel = Math.min(60, 110 / Math.max(1, Math.hypot(x,y)));
      setView(v => ({ ...v, x: v.x + travel*x, y: v.y + travel*y }), true);
    }
    if (!g || g.moved) return;
    const p = toImage(e.clientX, e.clientY);
    const rel = clampRel(p);
    if (mode === "gomme") {
      // le pointeur est capturé par la carte : on cherche ce qui est vraiment sous lui. Un trait d'abord, sinon la zone qui contient le point
      const line = document
        .elementsFromPoint(e.clientX, e.clientY)
        .map((el) => el.closest?.(".pm-line[data-stroke]"))
        .find(Boolean);
      const s = line ? strokes.find((x) => x.id === line.getAttribute("data-stroke")) : isMj ? zoneAt(p) : undefined;
      if (s && (isMj || s.data.createdBy === user.email))
        commit([{ path: paths.stroke(map.key, s.id), next: null, prev: s.data }], s.data.kind === "zone" ? "La zone n'a pas pu être effacée." : "Le trait n'a pas pu être effacé.");
      return;
    }
    if (mode === "pion") return placePion(rel);
    if (mode === "point")
      setEditing({
        item: null,
        pin: {
          name: "",
          ...rel,
          icon: "lieu",
          color: PIN_COLORS[0],
          tags: [],
          notes: "",
        },
      });
    else if (mode === "texte")
      setEditing({
        item: null,
        pin: {
          kind: "label",
          name: "",
          ...rel,
          color: PIN_COLORS[7],
          size: 1.6,
        },
      });
    else if (mode === "modele") {
      if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) return;
      cancelAnimationFrame(cursorFrame.current);
      setCursor(null);
      const entry = modelById(modelChoice);
      setSelected(
        savePin(
          null,
          {
            kind: "model",
            name: entry?.label ?? "Modèle",
            ...rel,
            model: modelChoice,
            rotation: modelAngle,
            size: modelSize,
          },
          false,
        ),
      );
    } else if (mode === "zone") {
      const first = zoneDraft[0];
      if (first && zoneDraft.length >= 3 && Math.hypot(first.x - p.x, first.y - p.y) * view.s < 16) closeZone(zoneDraft);
      else setZoneDraft((d) => [...d, p]);
    } else if (mode === "explorer" && isMj && !selected && zoneAt(p)) {
      // MJ : un clic dans une zone ouvre sa fiche (renommer, cacher, supprimer)
      const z = zoneAt(p)!;
      openZone(z.id, z.data);
    } else setSelected(null);
  };

  // ---------------------------------------------------------------- éléments : sélectionner et déplacer
  const itemPointer = useRef<{
    key: string;
    moved: boolean;
    sx: number;
    sy: number;
  } | null>(null);
  /** Un joueur ne touche qu'à ce qu'il a posé lui-même ; le MJ à tout. */
  const canEdit = (item: Item) => isMj || item.scope === "private" || item.data.createdBy === user.email;
  const canDrag = (item: Item) =>
    canEdit(item) &&
    ((mode === "point" && (!item.data.kind || item.data.kind === "pin")) || (mode === "texte" && item.data.kind === "label") || (mode === "modele" && item.data.kind === "model"));
  // ---------------------------------------------------------------- pions
  const canMovePion = (id: string) => isMj || id === user.uid;
  const pionChange = (id: string, next: Pion | null): Change => ({ path: paths.pion(id), next, prev: pions?.find((p) => p.id === id)?.data ?? null });
  /** Pose (ou déplace ici) le pion choisi : le sien pour un joueur ; un PNJ ou un personnage pour le MJ. */
  const placePion = (at: { x: number; y: number }) => {
    const pos = { map: map.key, x: at.x, y: at.y, updatedAt: Date.now() };
    if (!isMj) {
      const name = myCharacter?.identity?.name || user.email.split("@")[0];
      commit([pionChange(user.uid, { ...pos, name, color: myPion?.data.color ?? pionColor(user.uid) })], "Ton pion n'a pas pu être posé.");
      setSelected(`pion:${user.uid}`);
      return;
    }
    if (pionChoice === "npc") {
      const id = newId();
      commit([pionChange(id, { ...pos, name: "PNJ", color: PIN_COLORS[PIN_COLORS.length - 1], npc: true })], "Le pion n'a pas pu être posé.");
      setSelected(`pion:${id}`);
      return;
    }
    const c = characters?.find((x) => x.id === pionChoice);
    const prev = pions?.find((p) => p.id === pionChoice)?.data;
    commit([pionChange(pionChoice, { ...pos, name: prev?.name ?? c?.data.identity?.name ?? "Personnage", color: prev?.color ?? pionColor(pionChoice) })], "Le pion n'a pas pu être posé.");
    setSelected(`pion:${pionChoice}`);
  };
  const updatePion = (id: string, data: Pion, patch: Partial<Pion>) => {
    const next = { ...data, ...patch, updatedAt: Date.now() };
    if (!next.hidden) delete next.hidden;
    commit([pionChange(id, next)], "Le pion n'a pas pu être enregistré.");
  };
  const removePion = (id: string) => {
    commit([pionChange(id, null)], "Le pion n'a pas pu être retiré.");
    setSelected(null);
  };
  const focusPion = (id: string) => {
    const p = here.find((x) => x.id === id);
    const el = viewport.current;
    setSelected(`pion:${id}`);
    if (!p || !el) return;
    touched.current = true;
    setView((v) => {
      const s = Math.max(v.s, fit.current * 2.2);
      return { s, x: el.clientWidth / 2 - p.data.x * W * s, y: el.clientHeight / 2 - p.data.y * H * s };
    });
  };
  /** MJ : invite les joueurs connectés à rejoindre ce point. */
  const showToTable = (at: { x: number; y: number }, zoom: number, item?: string) => {
    const spot: Spotlight = { map: map.key, x: at.x, y: at.y, zoom: Math.max(1, Math.round(zoom * 100) / 100), at: Date.now() };
    if (item) spot.item = item;
    fail(backend.setDoc(paths.spotlight, spot), "La table n'a pas pu être prévenue.");
  };
  /** MJ : montre à la table ce que montre son écran. */
  const showView = () => {
    const el = viewport.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    showToTable(clampRel(toImage(r.left + r.width / 2, r.top + r.height / 2)), view.s / fit.current);
  };

  const pionHandlers = (id: string, data: Pion) => {
    const key = `pion:${id}`;
    return {
      onPointerDown: (e: ReactPointerEvent<HTMLElement>) => onItemDown(e, key),
      onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
        const p = itemPointer.current;
        if (!p || !canMovePion(id) || (mode !== "explorer" && mode !== "pion")) return;
        if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 4) p.moved = true;
        if (p.moved) setDrag({ key, ...clampRel(toImage(e.clientX, e.clientY)) });
      },
      onPointerUp: () => {
        const p = itemPointer.current;
        itemPointer.current = null;
        if (p?.moved && drag?.key === key) {
          updatePion(id, data, { x: drag.x, y: drag.y });
          setTimeout(() => setDrag(null), 250);
          return;
        }
        setSelected(key);
      },
      onKeyDown: (e: ReactKeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          focusPion(id);
        }
      },
    };
  };

  const onItemDown = (e: ReactPointerEvent<HTMLElement>, key: string) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    itemPointer.current = { key, moved: false, sx: e.clientX, sy: e.clientY };
  };
  const onItemMove = (e: ReactPointerEvent<HTMLElement>, item: Item) => {
    const p = itemPointer.current;
    if (!p || !canDrag(item)) return;
    if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 4) p.moved = true;
    if (p.moved) setDrag({ key: item.key, ...clampRel(toImage(e.clientX, e.clientY)) });
  };
  const onItemUp = (item: Item) => {
    const p = itemPointer.current;
    itemPointer.current = null;
    if (p?.moved && drag) {
      updateItem(item, { x: drag.x, y: drag.y });
      setTimeout(() => setDrag(null), 250);
      return;
    }
    setSelected(item.key);
  };
  const itemHandlers = (item: Item) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => onItemDown(e, item.key),
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => onItemMove(e, item),
    onPointerUp: () => onItemUp(item),
    // double-clic : traverser le passage, s'il mène quelque part
    onDoubleClick: () => {
      if (mode === "explorer" && linkLabel(item.data)) follow(item.data);
    },
    onKeyDown: (e: ReactKeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        focusItem(item.key);
      }
    },
  });

  const focusItem = (key: string) => {
    const it = items.find((i) => i.key === key);
    const el = viewport.current;
    setSelected(key);
    if (!it || !el) return;
    setView((v) => {
      const s = Math.max(v.s, fit.current * 2.2);
      return {
        s,
        x: el.clientWidth / 2 - it.data.x * W * s,
        y: el.clientHeight / 2 - it.data.y * H * s,
      };
    });
  };

  // ---------------------------------------------------------------- clavier
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (editing || zoneEdit) return;
      const t = e.target as HTMLElement;
      if (t.closest?.("input, textarea, select, dialog")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undoLast();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Escape") {
        if (toolsOpen) { setToolsOpen(false); return; }
        if (zoneDraft.length) setZoneDraft([]);
        else if (selected) setSelected(null);
        else setMode("explorer");
        return;
      }
      if (e.key === "Enter" && mode === "zone" && zoneDraft.length >= 3) return closeZone(zoneDraft);
      if (e.key === "Delete" && selectedItem) return deleteItem(selectedItem);
      if (e.key === "Delete" && selectedPion && canMovePion(selectedPion.id)) return removePion(selectedPion.id);
      const tool = TOOLS.find((x) => x.key.toLowerCase() === e.key.toLowerCase() && (isMj || !x.mj));
      if (tool) {
        setPaletteOpen(true);
        setToolsOpen(false);
        setMode(tool.mode);
        setZoneDraft([]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // ---------------------------------------------------------------- favoris, liens
  const favMaps = favorites?.maps ?? [];
  const favPins = favorites?.pins ?? [];
  const toggleFav = (kind: "maps" | "pins", id: string) =>
    fail(
      backend.setDoc(paths.favorites(user.uid), {
        maps: favMaps,
        pins: favPins,
        [kind]: toggleFavorite(favorites?.[kind], id),
      }),
      "Le favori n'a pas pu être enregistré.",
    );

  const unlockedSet = new Set(unlocked?.list ?? []);
  // destinations : les cartes rangées par royaume (celui-ci d'abord) et par niveau, puis les royaumes de l'Atlas
  const realmOrder = [map.realm, ...REALMS.map((r) => r.id).filter((id) => id !== map.realm)];
  const links: LinkTarget[] = [
    ...realmOrder
      .filter((id) => id === map.realm || isMj || unlockedSet.has(id))
      .flatMap((id) =>
        mapTree(maps, id)
          .filter(({ map: m }) => m.key !== map.key)
          .map(({ map: m, depth }) => ({
            value: `map:${m.key}`,
            label: "\u2003".repeat(depth) + m.name,
            group: `Cartes · ${REALMS.find((r) => r.id === id)?.name ?? id}`,
            image: mapImage(m),
          })),
      ),
    ...REALMS.filter((r) => isMj || isVisible(r, unlockedSet)).map((r) => ({
      value: `realm:${r.id}`,
      label: r.name,
      group: "Royaumes de l'Atlas",
    })),
  ];
  const passageTimer = useRef<number | null>(null);
  useEffect(() => () => { if (passageTimer.current !== null) clearTimeout(passageTimer.current); }, []);
  const follow = (pin: Pin) => {
    if (passageTimer.current !== null || !linkLabel(pin)) return;
    const el = viewport.current;
    if (pin.link?.map && el && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const s = Math.min(4, Math.max(view.s * 1.4, fit.current * 2.2));
      setView({s, x: el.clientWidth/2-pin.x*W*s, y: el.clientHeight/2-pin.y*H*s},true);
      passageTimer.current = window.setTimeout(() => {
        passageTimer.current = null;
        traverse(pin);
      },190);
    } else traverse(pin);
  };
  const traverse = (pin: Pin) => {
    const dest = pin.link?.map;
    // le pion du joueur passe avec lui, posé juste devant le passage qui ramène ici
    if (dest && !isMj && myPion?.data.map === map.key)
      fail(
        backend.listCollection<Pin>(paths.pins(dest)).then((docs) => {
          const back = docs.find((d) => d.data.link?.map === map.key && !d.data.hidden && !d.data.sealed && seenBy(d.data.only,user.uid));
          const at = back ? { x: back.data.x, y: Math.min(1, back.data.y + 0.07) } : { x: 0.5, y: 0.5 };
          return backend.setDoc(paths.pion(user.uid), { ...myPion.data, map: dest, ...at, updatedAt: Date.now() });
        }),
        "Ton pion n'a pas pu te suivre.",
      );
    if (dest) navigate(`/lieux/${dest}`, { viewTransition: true, state: { from: map.key } });
    else if (pin.link?.realm) navigate("/", { viewTransition: true, state: { realm: pin.link.realm } });
  };
  const linkLabel = (pin: Pin) => {
    if (pin.sealed && !isMj) return null;
    if (pin.link?.map) {
      const m = maps.find((x) => x.key === pin.link!.map);
      return m ? `${pin.kind === "model" ? "Traverser" : "Ouvrir la carte"} · ${m.name}` : null;
    }
    if (pin.link?.realm) {
      const r = REALMS.find((x) => x.id === pin.link!.realm);
      return r && (isMj || isVisible(r, unlockedSet)) ? `Voir dans l'Atlas · ${r.name}` : null;
    }
    return null;
  };

  const myStrokes = strokes.filter((s) => s.data.kind !== "zone" && s.data.createdBy === user.email);
  const eraseMine = () => {
    setConfirm(null);
    commit(
      myStrokes.map((s) => ({
        path: paths.stroke(map.key, s.id),
        next: null,
        prev: s.data,
      })),
      "Les traits n'ont pas pu être effacés.",
    );
  };

  const realmName = REALMS.find((r) => r.id === map.realm)?.name ?? "Atlas";
  const iconsPresent = [...new Set(items.filter((i) => !i.data.kind || i.data.kind === "pin").map((i) => pinIcon(i.data.icon)))];
  const q = query.trim().toLowerCase();
  const listed = [...pins, ...models]
    .filter(({ data }) => !q || data.name.toLowerCase().includes(q) || (data.tags ?? []).some((t) => t.toLowerCase().includes(q)))
    .sort((a, b) => a.data.name.localeCompare(b.data.name, "fr"));

  const activeModel = models.find(item => item.key === selected && canEdit(item));
  useEffect(() => { setAdjust(null); }, [activeModel?.key, mode]);
  const compact = new Set(models.filter(({key,data}) => key !== selected &&
    modelFootprint(data.model, data.size) * view.s < 22).map(item => item.key));
  const placed: PlacedModel[] = models.filter(item => !compact.has(item.key)).map(({ key, data }) => {
    const at = drag?.key === key ? drag : data;
    return {
      key,
      model: data.model ?? "",
      x: at.x * W,
      y: at.y * H,
      rotation: adjust?.key === key ? adjust.rotation : data.rotation ?? 0,
      size: adjust?.key === key ? adjust.size : data.size ?? 1,
      selected: selected === key,
      hovered: hoverModel === key,
      tint: data.color,
      hidden: !!data.hidden,
    };
  });
  const searchModels = fold(modelSearch.trim());
  const choices = mode !== "modele" ? [] : MODELS.filter(x => searchModels ? fold(`${x.group} ${x.label}`).includes(searchModels) : x.group === modelGroup);
  if (mode === "modele" && !paletteOpen && cursor) {
    const x = (cursor.x-view.x)/view.s, y = (cursor.y-view.y)/view.s;
    if (x >= 0 && x <= W && y >= 0 && y <= H && (isMj || (fog !== undefined && isRevealed(fog,x,y)))) {
      placed.push({key:"preview",model:modelChoice,x,y,rotation:modelAngle,size:modelSize,preview:true,selected:true,hidden:false});
    }
  }
  const [showNames, setShowNames] = useState(false);
  // Mesurer le texte sans la transformation de la carte, même pendant le zoom.
  const nameLayout = JSON.stringify([W, H, selected, showNames, drag,
    pins.map(({ key, data }) => [key, data.x, data.y, data.name]),
    here.map(({ id, data }) => [id, data.x, data.y, data.name])]);
  useLayoutEffect(() => {
    const root = viewport.current;
    if (!root) return;
    const labels = Array.from(root.querySelectorAll<HTMLElement>(".pm-pin-name"));
    const arrange = () => {
      const items = labels.map(label => {
        const button = label.parentElement!;
        const pawn = button.classList.contains("pm-pion");
        const radius = button.offsetHeight / (2 * nameK);
        return {
          x: parseFloat(button.style.left) * view.s,
          y: parseFloat(button.style.top) * view.s - (pawn ? 0 : radius),
          radius, pawn, selected: button.classList.contains("is-selected"),
          width: label.offsetWidth, height: label.offsetHeight,
        };
      });
      placeNames(items).forEach(({ dx, dy, quiet }, i) => {
        const label = labels[i];
        label.style.setProperty("--dx", dx + "px");
        label.style.setProperty("--dy", dy + "px");
        label.classList.toggle("is-quiet", quiet || (!items[i].pawn && !showNames));
      });
    };
    arrange();
    const observer = new ResizeObserver(arrange);
    labels.forEach(label => observer.observe(label));
    return () => observer.disconnect();
  }, [nameLayout, nameK, view.s, showNames]);
  const pointCount = pins.length + models.length;
  const hiddenCount = hiddenLayers.size + hiddenIcons.size + Number(!!plane);
  const panelTabs: { id: PanelTab; label: string; count?: number }[] = [
    { id: "lieu", label: "Lieu" },
    { id: "points", label: "Points", count: pointCount },
    { id: "notes", label: "Notes" },
    ...(isMj ? [{ id: "mj" as PanelTab, label: "MJ" }] : []),
  ];
  // flèches gauche/droite entre les onglets, comme une barre d'onglets native
  const onTabKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = panelTabs.findIndex((t) => t.id === tab);
    const next = panelTabs[(i + (e.key === "ArrowRight" ? 1 : panelTabs.length - 1)) % panelTabs.length];
    setTab(next.id);
    document.getElementById(`pm-tab-${next.id}`)?.focus();
  };
  const tools = TOOLS.filter((t) => isMj || !t.mj);
  const fogOn = !!fog?.enabled || (!isMj && fog === undefined);
  const transform = `translate(${view.x}px, ${view.y}px) scale(${view.s})`;
  const fogPath = (pts: { x: number; y: number }[]) => (pts.length === 1 ? `M${pts[0].x} ${pts[0].y}l0.1 0` : strokePath(pts));

  // ---------------------------------------------------------------- rendu
  return (
    <div className={toolsOpen ? "place-map tools-open" : "place-map"}>
      <div className="pm-stage">
        {imageState !== "ready" && <div className="pm-loading" role="status">
          {imageState === "failed" ? "Image de la carte indisponible" : "Ouverture de la carte…"}
        </div>}
        <div ref={viewport} className={`pm-viewport is-${mode}`} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
          onPointerLeave={() => { cancelAnimationFrame(cursorFrame.current); setCursor(null); }}
          onPointerCancel={e => { setFrame(null); pointers.current.delete(e.pointerId); gesture.current = null; setStroke(null); setCursor(null); }}>
          <div className="pm-world" style={{ width: W, height: H, transform }}>
            <img style={{viewTransitionName: mapTransition(map.key)}} onLoad={() => setImageState("ready")} onError={() => setImageState("failed")} src={mapImage(map)} width={W} height={H} alt={`Carte de ${map.name}`} draggable={false} />
            <svg className="pm-strokes" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
              {lines.map(({ id, data }) => (
                <path key={id} className="pm-line" data-stroke={id} d={strokePath(data.points ?? [])} stroke={data.color} strokeWidth={data.width} />
              ))}
              {draft && <path className="pm-line" d={strokePath(draft.points)} stroke={draft.color} strokeWidth={draft.width} />}
              {zoneDraft.length > 0 && (
                <g className="pm-zone-draft">
                  <path d={strokePath(zoneDraft)} strokeWidth={2 / view.s} />
                  {zoneDraft.map((p, i) => (
                    <circle key={i} cx={p.x} cy={p.y} r={(i === 0 ? 6 : 4) / view.s} />
                  ))}
                </g>
              )}
            </svg>
          </div>

          {flatModels ? <div className="pm-world" style={{width:W,height:H,transform,pointerEvents:"none"}}>
            {placed.map(m => <img key={m.key} alt="" className="pm-flat-model" src={modelPreview(m.model)}
              style={{left:m.x,top:m.y,width:modelFootprint(m.model,m.size),opacity:m.preview ? .6 : 1}}/>)}
          </div> : (placed.length > 0 || mode === "modele") && box.w > 1 && (
            <ModelBoundary onError={() => setFlatModels(true)}>
              <Suspense fallback={null}>
                <ModelLayer models={placed} view={view} width={box.w} height={box.h} mapHeight={H} />
              </Suspense>
            </ModelBoundary>
          )}

          <div className="pm-world pm-world-over" style={{ width: W, height: H, transform }}>
            {mode === "groupe" && <>
              {frame && <div className="pm-selection-frame" style={{left:frame.x, top:frame.y, width:frame.w, height:frame.h}} />}
              {group.map(({key,data}) => <span key={key} className="pm-selection-mark" style={{
                left:data.x*W, top:data.y*H,transform: `translate(-50%,-50%) scale(${1/view.s})`
              }} />)}
            </>}
            {(fogOn || fogDraft) && (
              <svg className={`pm-fog${isMj ? " is-mj" : ""}`} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
                <defs>
                  {/* zone de calcul = toute la carte : sinon le flou est coupé net et dessine des barres */}
                  <filter id={`fog-soft-${map.key}`} filterUnits="userSpaceOnUse" x={-W * 0.1} y={-H * 0.1} width={W * 1.2} height={H * 1.2}>
                    <feGaussianBlur stdDeviation="16" />
                  </filter>
                  {/* brume : bruit doux teinté, posé sur le voile */}
                  <filter id={`fog-mist-${map.key}`} filterUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
                    <feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="4" seed="7" />
                    <feColorMatrix values="0 0 0 0 0.62  0 0 0 0 0.66  0 0 0 0 0.86  0 0 0 0.55 -0.12" />
                  </filter>
                  <mask id={`fog-${map.key}`} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
                    <rect width={W} height={H} fill="white" />
                    <g filter={`url(#fog-soft-${map.key})`} stroke="black" fill="none" strokeLinecap="round" strokeLinejoin="round">
                      {(fog?.reveals ?? []).map((r, i) => {
                        const pts: { x: number; y: number }[] = [];
                        for (let j = 0; j + 1 < r.p.length; j += 2) pts.push({ x: r.p[j], y: r.p[j + 1] });
                        return pts.length ? <path className="pm-fog-opening" key={i} d={fogPath(pts)} strokeWidth={r.w} /> : null;
                      })}
                      {fogDraft && <path d={fogPath(fogDraft)} strokeWidth={fogWidth} />}
                    </g>
                  </mask>
                </defs>
                <g mask={`url(#fog-${map.key})`}>
                  <rect width={W} height={H} className="pm-fog-veil" />
                  <rect width={W} height={H} className="pm-fog-mist" filter={`url(#fog-mist-${map.key})`} />
                </g>
              </svg>
            )}

            {/* zones au-dessus du voile : le MJ les voit nettement même sous le brouillard */}
            {zones.length > 0 && (
              <svg className="pm-zones" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
                {zones.map(({ id, data }) => {
                  const pts = data.points ?? [];
                  if (pts.length < 3) return null;
                  if (!isMj && !isRevealed(fog, ...centroid(pts))) return null;
                  const d = strokePath(pts) + "Z";
                  return (
                    <g key={id} className={`pm-zone${data.hidden ? " is-hidden" : ""}`} style={{ ["--zone" as string]: data.color }}>
                      <path className="pm-zone-halo" d={d} strokeWidth={5 / view.s} />
                      <path className="pm-zone-edge" d={d} data-stroke={id} strokeWidth={2.5 / view.s} strokeDasharray={data.hidden ? `${6 / view.s} ${5 / view.s}` : undefined} />
                    </g>
                  );
                })}
              </svg>
            )}

            {zones.map(({ id, data }) => {
              const pts = data.points ?? [];
              if (!pts.length) return null;
              const [cx, cy] = centroid(pts);
              // sous le brouillard, le nom d'une zone ne doit pas trahir ce qu'elle cache
              if (!isMj && !isRevealed(fog, cx, cy)) return null;
              return (
                <button
                  key={id}
                  type="button"
                  className={`pm-item pm-zone-name${data.hidden ? " is-hidden" : ""}${isMj && data.only?.length ? " is-only" : ""}`}
                  style={{
                    left: cx,
                    top: cy,
                    ["--zone" as string]: data.color,
                    ["--inv" as string]: 1 / view.s,
                  }}
                  disabled={!isMj}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => openZone(id, data)}
                >
                  {data.name}
                </button>
              );
            })}

            {models.map((item) => {
              const at = drag?.key === item.key ? drag : item.data;
              const size = modelFootprint(item.data.model, item.data.size ?? 1);
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`pm-item pm-model-handle${selected === item.key ? " is-selected" : ""}${revealing.has(item.key) ? " is-revealing" : ""}`}
                  style={{
                    left: at.x * W,
                    top: at.y * H,
                    width: Math.max(size, 18 / view.s),
                    height: Math.max(size * 0.8, 16 / view.s),
                  }}
                  aria-label={item.data.link ? `${item.data.name}, passage${item.data.sealed ? " scellé" : ""}` : item.data.name}
                  onPointerEnter={e => { if (e.pointerType === "mouse") setHoverModel(item.key); }}
                  onPointerLeave={() => setHoverModel(null)}
                  {...itemHandlers(item)}
                >
                  {compact.has(item.key) && <span className="pm-mini-model" aria-hidden="true" style={{transform: `scale(${1/view.s})`}}>
                    <MapGlyph name={item.data.sealed ? "prive" : item.data.link ? "portail" : "modele"} size={14} />
                  </span>}
                  {(
                    <span className={`pm-model-name${showNames ? "" : " is-quiet"}`} style={{ ["--inv" as string]: 1 / view.s }}>
                      {item.data.link && <MapGlyph name={item.data.sealed ? "prive" : "portail"} size={13} />}
                      {item.data.name}
                    </span>
                  )}
                </button>
              );
            })}

            {activeModel && !drag && (mode === "modele" || mode === "explorer") &&
              <ModelGrips key={activeModel.key} item={activeModel} scale={view.s} width={W} height={H}
                preview={adjust} onPreview={setAdjust} onCommit={patch => updateItem(activeModel,patch)} />}
            {labels.map((item) => {
              const at = drag?.key === item.key ? drag : item.data;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`pm-item pm-label${selected === item.key ? " is-selected" : ""}${item.data.hidden ? " is-hidden" : ""}${revealing.has(item.key) ? " is-revealing" : ""}`}
                  style={{
                    left: at.x * W,
                    top: at.y * H,
                    color: item.data.color,
                    fontSize: Math.max(22 * (item.data.size ?? 1.6), (8 + 3 * (item.data.size ?? 1.6)) / view.s),
                  }}
                  {...itemHandlers(item)}
                >
                  {item.data.name}
                </button>
              );
            })}

            {pins.map((item) => {
              const { key, data } = item;
              const at = drag?.key === key ? drag : data;
              const cls = ["pm-item", "pm-pin", selected === key && "is-selected", data.hidden && "is-hidden", isMj && data.only?.length && "is-only", item.scope === "private" && "is-private", data.link && "is-link", data.link && data.sealed && "is-sealed", revealing.has(key) && "is-revealing"];
              return (
                <button
                  key={key}
                  type="button"
                  className={cls.filter(Boolean).join(" ")}
                  style={{
                    left: at.x * W,
                    top: at.y * H,
                    ["--pin" as string]: data.color ?? PIN_COLORS[0],
                    ["--inv" as string]: pinK,
                    ["--name-k" as string]: nameK,
                  }}
                  aria-label={data.name}
                  {...itemHandlers(item)}
                >
                  <span className="pm-pin-mark">
                    <PinGlyph icon={pinIcon(data.icon)} size={17} />
                  </span>
                  <span className="pm-pin-name">{data.name}</span>
                </button>
              );
            })}

            {beacon && <span key={beacon.at} className="pm-beacon" style={{ left: beacon.x * W, top: beacon.y * H, ["--inv" as string]: 1 / view.s }} aria-hidden="true" />}

            {here.map(({ id, data }) => {
              const key = `pion:${id}`;
              const at = drag?.key === key ? drag : data;
              const cls = ["pm-item", "pm-pion", selected === key && "is-selected", data.hidden && "is-hidden", data.npc && "is-npc", id === user.uid && "is-mine", canMovePion(id) && "is-movable"];
              return (
                <button
                  key={key}
                  type="button"
                  className={cls.filter(Boolean).join(" ")}
                  style={{
                    left: at.x * W,
                    top: at.y * H,
                    ["--pin" as string]: data.color,
                    ["--inv" as string]: pinK,
                    ["--name-k" as string]: nameK,
                  }}
                  aria-label={`Pion · ${data.name}`}
                  {...pionHandlers(id, data)}
                >
                  <span className="pm-pion-mark" aria-hidden="true">
                    {pionInitials(data.name)}
                  </span>
                  <span className="pm-pin-name">{data.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {view.s > fit.current * 1.45 && !fogOn && mode === "explorer" && (
          <button type="button" className="pm-overview" aria-label="Se repérer sur la carte" title="Centrer sur cette zone"
            onClick={e => {
              const rect=e.currentTarget.getBoundingClientRect();
              if (!e.detail) { recenter(true); return; }
              const x = (e.clientX-rect.left)/rect.width, y = (e.clientY-rect.top)/rect.height;
              setView({...view, x:box.w/2-x*W*view.s, y:box.h/2-y*H*view.s},true);
            }}>
            <img src={mapImage(map)} alt=""/>
            <span style={{ left:`${-100*view.x/(W*view.s)}%`,top:`${-100*view.y/(H*view.s)}%`,
              width:`${100*box.w/(W*view.s)}%`,height:`${100*box.h/(H*view.s)}%` }}/>
          </button>
        )}

        {/* ---------------------------------------------------------------- barre d'outils */}
        <div className="pm-hud">
          <div className="pm-mobile-tools">
            <button type="button" className="btn" aria-pressed={mode === "explorer"} onClick={() => {
              setMode("explorer"); setZoneDraft([]); setToolsOpen(false);
            }}><MapGlyph name="explorer" /> Explorer</button>
            <button type="button" className="btn" aria-expanded={toolsOpen} aria-controls="map-tools"
              onClick={() => setToolsOpen(open => !open)}>
              {toolsOpen ? "Fermer" : mode === "explorer" ? "Outils" : tools.find(t => t.mode === mode)?.label}
            </button>
            <button type="button" className="btn" aria-label="Recentrer la carte" onClick={() => {
              touched.current = false; recenter(true);
            }}><MapGlyph name="recentrer" /></button>
          </div>
          <nav id="map-tools" className="pm-rail" aria-label="Outils de la carte">
            <div className="pm-rail-group" role="toolbar" aria-label="Outils">
              {tools.map((t) => (
                <button
                  key={t.mode}
                  type="button"
                  className={`pm-tool${t.mj ? " is-mj" : ""}`}
                  aria-pressed={mode === t.mode}
                  aria-label={t.label}
                  aria-keyshortcuts={t.key}
                  data-tip={t.label}
                  data-key={t.key}
                  onClick={() => {
                    setPaletteOpen(t.mode !== "modele" || mode !== "modele" || !paletteOpen);
                    setMode(t.mode);
                    setToolsOpen(false);
                    setZoneDraft([]);
                  }}
                >
                  <MapGlyph name={t.glyph} /><span className="pm-tool-caption">{t.label}</span>
                </button>
              ))}
            </div>
            <div className="pm-rail-group">
              <button type="button" className="pm-tool" aria-label="Annuler" aria-keyshortcuts="Control+Z" data-tip="Annuler" data-key="Ctrl Z" disabled={!undo.length} onClick={undoLast}>
                <MapGlyph name="annuler" />
              </button>
            </div>
            <div className="pm-rail-group">
              <button type="button" className="pm-tool" aria-label="Zoomer" data-tip="Zoomer" onClick={() => zoomCenter(1.4)}>
                <MapGlyph name="plus" />
              </button>
              <button type="button" className="pm-tool" aria-label="Dézoomer" data-tip="Dézoomer" onClick={() => zoomCenter(1 / 1.4)}>
                <MapGlyph name="moins" />
              </button>
              <button type="button" className="pm-tool" aria-label="Recentrer la carte" data-tip="Recentrer" onClick={() => ((touched.current = false), recenter(true))}>
                <MapGlyph name="recentrer" />
              </button>
            </div>
            {isMj && (
              <div className="pm-rail-group">
                <ShowViewButton onShow={showView} />
              </div>
            )}
          </nav>

          {mode === "groupe" && isMj && <div className="pm-flyout pm-selection">
            <span role="status">{relocating ? "Choisis le nouveau centre sur la carte" : group.length ? `Sélection · ${group.length}` : "Encadre les éléments partagés"}</span>
            {group.length > 0 && <div className="pm-flyout-row">
              <button type="button" className="btn btn-small" disabled={groupPending} onClick={() => setRelocating(!relocating)}>{relocating ? "Annuler" : "Déplacer"}</button>
              {!relocating && <button type="button" className="btn btn-small" disabled={groupPending} onClick={() => void transformGroup()}>Cacher aux joueurs</button>}
            </div>}
          </div>}
          {mode === "surligner" && (
            <div className="pm-flyout" role="group" aria-label="Surligneur">
              <div className="pm-flyout-row">
                {HIGHLIGHT_COLORS.map((c) => (
                  <button key={c} type="button" className="pm-swatch" style={{ background: c }} aria-pressed={hlColor === c} aria-label={COLOR_NAME[c] ?? c} title={COLOR_NAME[c]} onClick={() => setHlColor(c)} />
                ))}
              </div>
              <div className="pm-flyout-row">
                {HIGHLIGHT_WIDTHS.map((w, i) => (
                  <button key={w} type="button" className="pm-width" aria-pressed={hlWidth === w} aria-label={`Trait ${WIDTH_LABEL[i].toLowerCase()}`} title={WIDTH_LABEL[i]} onClick={() => setHlWidth(w)}>
                    <span style={{ width: 4 + w / 2.4, height: 4 + w / 2.4 }} />
                  </button>
                ))}
              </div>
            </div>
          )}
          {mode === "pion" && isMj && (
            <div className="pm-flyout" role="group" aria-label="Pion à poser">
              <div className="pm-flyout-row pm-pion-choices">
                <button type="button" className="pm-chip" aria-pressed={pionChoice === "npc"} onClick={() => setPionChoice("npc")}>
                  PNJ
                </button>
                {(characters ?? []).map((c) => (
                  <button key={c.id} type="button" className="pm-chip" aria-pressed={pionChoice === c.id} onClick={() => setPionChoice(c.id)}>
                    {c.data.identity?.name || c.id}
                  </button>
                ))}
              </div>
            </div>
          )}
          {mode === "gomme" && (
            <div className="pm-flyout" role="group" aria-label="Gomme">
              {confirm === "erase" ? (
                <div className="pm-flyout-row">
                  <button type="button" className="btn btn-small is-danger" onClick={eraseMine}>
                    Effacer mes {myStrokes.length} traits
                  </button>
                  <button type="button" className="btn btn-small" onClick={() => setConfirm(null)}>
                    Garder
                  </button>
                </div>
              ) : (
                <button type="button" className="btn btn-small" disabled={!myStrokes.length} onClick={() => setConfirm("erase")}>
                  Effacer tous mes traits
                </button>
              )}
            </div>
          )}
          {mode === "zone" && zoneDraft.length > 0 && (
            <div className="pm-flyout" role="group" aria-label="Zone">
              <div className="pm-flyout-row">
                <button type="button" className="btn btn-small btn-primary" disabled={zoneDraft.length < 3} onClick={() => closeZone(zoneDraft)}>
                  Fermer la zone
                </button>
                <button type="button" className="btn btn-small" onClick={() => setZoneDraft([])}>
                  Abandonner
                </button>
              </div>
            </div>
          )}
          {mode === "brume" && (
            <div className="pm-flyout" role="group" aria-label="Brouillard">
              <label className="check">
                <input
                  type="checkbox"
                  checked={fogOn}
                  onChange={(e) =>
                    commit(
                      [
                        {
                          path: paths.fog(map.key),
                          next: { ...(fog ?? {}), enabled: e.target.checked },
                          prev: fog ?? null,
                        },
                      ],
                      "Le brouillard n'a pas pu être enregistré.",
                    )
                  }
                />
                Brouillard actif
              </label>
              <div className="pm-flyout-row">
                {FOG_WIDTHS.map((w, i) => (
                  <button key={w} type="button" className="pm-width" aria-pressed={fogWidth === w} aria-label={`Pinceau ${WIDTH_LABEL[i].toLowerCase()}`} title={WIDTH_LABEL[i]} onClick={() => setFogWidth(w)}>
                    <span style={{ width: 6 + i * 7, height: 6 + i * 7 }} />
                  </button>
                ))}
              </div>
              {confirm === "fog" ? (
                <div className="pm-flyout-row">
                  <button
                    type="button"
                    className="btn btn-small is-danger"
                    onClick={() => {
                      setConfirm(null);
                      commit(
                        [
                          {
                            path: paths.fog(map.key),
                            next: { ...(fog ?? {}), reveals: [] },
                            prev: fog ?? null,
                          },
                        ],
                        "Le brouillard n'a pas pu être enregistré.",
                      );
                    }}
                  >
                    Tout recouvrir
                  </button>
                  <button type="button" className="btn btn-small" onClick={() => setConfirm(null)}>
                    Garder
                  </button>
                </div>
              ) : (
                <button type="button" className="btn btn-small" disabled={!fog?.reveals?.length} onClick={() => setConfirm("fog")}>
                  Recouvrir toute la carte
                </button>
              )}
            </div>
          )}
          {mode === "modele" && !paletteOpen && <div className="pm-flyout pm-placement">
            <button type="button" className="pm-chip" onClick={() => setPaletteOpen(true)} title="Changer de modèle">
              <img src={modelPreview(modelChoice)} alt=""/>{modelById(modelChoice)?.label}
            </button>
            <button type="button" className="pm-tool" aria-label="Tourner avant la pose" onClick={() => setModelAngle(a => (a+45)%360)}><MapGlyph name="tourner"/></button>
            <label>{modelAngle}° · {Math.round(modelSize*100)} %
              <input aria-label="Taille avant la pose" type="range" min={.4} max={4} step={.1} value={modelSize} onChange={e => setModelSize(Number(e.target.value))}/>
            </label>
          </div>}
          {mode === "modele" && paletteOpen && (
            <div className="pm-flyout pm-palette" role="group" aria-label="Modèles 3D">
              <label className="field"><input type="search" value={modelSearch} onChange={e => setModelSearch(e.target.value)}
                placeholder="Rechercher dans toutes les familles…" aria-label="Rechercher un modèle" /></label>
              {!searchModels && <div className="pm-chips" role="tablist" aria-label="Familles">
                {MODEL_GROUPS.map((g) => (
                  <button key={g} type="button" role="tab" aria-selected={modelGroup === g} className="pm-chip" onClick={() => setModelGroup(g)}>
                    {g}
                  </button>
                ))}
              </div>}
              {!choices.length && <span role="status">Aucun modèle trouvé.</span>}
              <ul className="pm-palette-grid">
                {choices.map((x) => (
                  <li key={x.id}>
                    <button
                      type="button"
                      className="pm-model-tile"
                      aria-pressed={modelChoice === x.id}
                      onClick={() => {
                        setModelChoice(x.id);
                        setPaletteOpen(false);
                        setModelAngle(0); setModelSize(1);
                      }}
                    >
                      <img src={modelPreview(x.id)} alt="" width={56} height={56} loading="lazy" />
                      <span>{x.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {error && (
          <p className="pm-error" role="alert">
            {error}
          </p>
        )}
      </div>

      {/* ---------------------------------------------------------------- carnet du lieu */}
      <aside className="pm-panel" aria-labelledby="pm-place-name">
        <header className="pm-panel-head">
          <nav className="pm-crumbs" aria-label="Chemin">
            <Link viewTransition to="/" state={{ realm: map.realm }} className="pm-crumb">
              <MapGlyph name="retour" size={16} />
              {realmName}
            </Link>
            {ancestors.map((a) => (
              <Link viewTransition key={a.key} to={`/lieux/${a.key}`} className="pm-crumb">
                {a.name}
              </Link>
            ))}
          </nav>
          <div className="pm-panel-title">
            <h1 id="pm-place-name">{map.name}</h1>
            <button
              type="button"
              className={`pm-tool${favMaps.includes(map.key) ? " is-fav" : ""}`}
              aria-pressed={favMaps.includes(map.key)}
              aria-label="Lieu favori"
              data-tip="Lieu favori"
              onClick={() => toggleFav("maps", map.key)}
            >
              <MapGlyph name="favori" filled={favMaps.includes(map.key)} />
            </button>
          </div>
          {map.subtitle && <p className="pm-subtitle">{map.subtitle}</p>}
          {description !== undefined && <Ambience editable={isMj} value={description?.ambience ?? ""}
            onSave={ambience => backend.setDoc(paths.description(map.key), { ambience }, {merge:true})} />}
        </header>

        {selectedPion ? (
          <PionDetail
            key={selectedPion.id}
            pion={selectedPion.data}
            isMj={isMj}
            mine={selectedPion.id === user.uid}
            canEdit={canMovePion(selectedPion.id)}
            onBack={() => setSelected(null)}
            onPatch={(patch) => updatePion(selectedPion.id, selectedPion.data, patch)}
            onRemove={() => removePion(selectedPion.id)}
            onShow={isMj ? () => showToTable(selectedPion.data, 2.5, `pion:${selectedPion.id}`) : undefined}
          />
        ) : selectedItem ? (
          <ItemDetail
            key={selectedItem.key}
            item={selectedItem}
            isMj={isMj}
            fav={favPins.includes(`${map.key}/${selectedItem.id}`)}
            canEdit={canEdit(selectedItem)}
            audience={isMj ? audienceOf(selectedItem.data.only) : null}
            linkLabel={linkLabel(selectedItem.data)}
            onFollow={() => follow(selectedItem.data)}
            onFav={() => toggleFav("pins", `${map.key}/${selectedItem.id}`)}
            onBack={() => setSelected(null)}
            onEdit={() => setEditing({ item: selectedItem, pin: selectedItem.data })}
            onPatch={(patch) => updateItem(selectedItem, patch)}
            onDelete={() => deleteItem(selectedItem)}
            onShow={isMj && selectedItem.scope === "shared" ? () => showToTable(selectedItem.data, 2.5, selectedItem.key) : undefined}
            onDeleteWithReturn={isMj && selectedItem.data.link?.map && selectedItem.scope === "shared" ? () => deleteWithReturn(selectedItem) : undefined}
            onCreateInside={
              isMj && selectedItem.data.kind === "model" && !selectedItem.data.link && selectedItem.scope === "shared"
                ? () =>
                    setAddingMap({
                      name: selectedItem.data.name,
                      from: selectedItem,
                    })
                : undefined
            }
          />
        ) : (
          <>
            <div className="pm-tabs" role="tablist" aria-label="Carnet du lieu" onKeyDown={onTabKey}>
              {panelTabs.map((t) => (
                <button key={t.id} type="button" role="tab" id={`pm-tab-${t.id}`} className="pm-tab" aria-selected={tab === t.id} aria-controls="pm-tabpanel" tabIndex={tab === t.id ? 0 : -1} onClick={() => setTab(t.id)}>
                  {t.label}
                  {t.count !== undefined && <span className="num">{t.count}</span>}
                </button>
              ))}
            </div>

            <div id="pm-tabpanel" className="pm-tabpanel" role="tabpanel" aria-labelledby={`pm-tab-${tab}`}>
              {tab === "lieu" && (
                <>
                  {isMj ? (
                    <section aria-labelledby="pm-desc">
                      <h2 id="pm-desc">Description</h2>
                      <AutoText
                        label="Description du lieu"
                        value={description?.text ?? ""}
                        rows={6}
                        onSave={(text) =>
                          backend.setDoc(paths.description(map.key), {
                            text,
                            updatedAt: Date.now(),
                          }, {merge:true})
                        }
                      />
                    </section>
                  ) : description?.text ? (
                    <p className="pm-desc">{description.text}</p>
                  ) : null}

                  {here.length > 0 && (
                    <section aria-labelledby="pm-present">
                      <h2 id="pm-present">
                        Présents ici <span className="num">{here.length}</span>
                      </h2>
                      <ul className="pm-present">
                        {here.map(({ id, data }) => (
                          <li key={id}>
                            <button type="button" className={`pm-present-row${data.hidden ? " is-hidden" : ""}`} style={{ ["--pin" as string]: data.color }} onClick={() => focusPion(id)}>
                              <span className="pm-pion-mark" aria-hidden="true">
                                {pionInitials(data.name)}
                              </span>
                              <span className="pm-inner-name">{data.name}</span>
                              {data.hidden && <MapGlyph name="masque" size={14} />}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  <InChronicle mapKey={map.key} />

                  {(inner.length > 0 || isMj) && (
                    <section aria-labelledby="pm-inner">
                      <h2 id="pm-inner">Cartes intérieures {inner.length > 0 && <span className="num">{inner.length}</span>}</h2>
                      {inner.length > 0 && (
                        <ul className="pm-inner-maps">
                          {inner.map((m) => {
                            const closed = isMj && access?.open?.[m.key] !== undefined && access.open[m.key] !== "all";
                            return (
                              <li key={m.key}>
                                <Link to={`/lieux/${m.key}`} className="pm-inner-map">
                                  <img src={mapImage(m)} alt="" width={56} height={40} loading="lazy" />
                                  <span>
                                    <span className="pm-inner-name">{m.name}</span>
                                    {m.subtitle && <span className="pm-inner-sub">{m.subtitle}</span>}
                                  </span>
                                  {closed && <MapGlyph name="prive" size={14} />}
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      {isMj && (
                        <button type="button" className="btn btn-small" onClick={() => setAddingMap({ name: "", from: null })}>
                          <MapGlyph name="plus" size={16} />
                          Ajouter une carte ici
                        </button>
                      )}
                    </section>
                  )}

                  {!isMj && !description?.text && inner.length === 0 && <p className="pm-empty">Rien d'écrit sur ce lieu pour l'instant.</p>}
                </>
              )}

              {tab === "points" && (
                <section aria-label="Points du lieu">
                  <div className="pm-search-row">
                    <label className="visually-hidden" htmlFor="pm-search">
                      Chercher un point
                    </label>
                    <input id="pm-search" className="pm-search" type="search" placeholder="Nom ou étiquette…" value={query} onChange={(e) => setQuery(e.target.value)} />
                    <button type="button" className="pm-chip" aria-expanded={filtersOpen} aria-controls="pm-filters" onClick={() => setFiltersOpen((o) => !o)}>
                      Filtres
                      {hiddenCount > 0 && <span className="num">{hiddenCount}</span>}
                    </button>
                  </div>
                  {filtersOpen && (
                    <div id="pm-filters" className="pm-filters">
                      <span className="field-label">Plan des points d’intérêt</span>
                      <div className="pm-chips" role="group" aria-label="Plan">
                        <button className="pm-chip" type="button" aria-pressed={!plane} onClick={()=>setPlane(null)}>Tous</button>
                        {PLANES.map(p=><button key={p} type="button" className="pm-chip" aria-pressed={plane===p}
                          onClick={()=>{setPlane(plane===p?null:p);setSelected(null);}}>{p}</button>)}
                      </div>
                      <div className="pm-chips" role="group" aria-label="Calques">
                        <button type="button" className="pm-chip" aria-pressed={showNames} onClick={() => setShowNames(value => !value)}>
                          Noms des points
                        </button>
                        {LAYERS.map((l) => (
                          <button key={l.id} type="button" className="pm-chip" aria-pressed={!hiddenLayers.has(l.id)} onClick={() => setHiddenLayers((x) => toggleIn(x, l.id))}>
                            {l.label}
                          </button>
                        ))}
                      </div>
                      {iconsPresent.length > 1 && (
                        <div className="pm-chips" role="group" aria-label="Pictogrammes">
                          {iconsPresent.map((i) => (
                            <button key={i} type="button" className="pm-chip has-glyph" aria-pressed={!hiddenIcons.has(i)} onClick={() => setHiddenIcons((x) => toggleIn(x, i))}>
                              <PinGlyph icon={i} size={14} />
                              {PIN_ICON_LABEL[i]}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  {sharedPins === undefined ? (
                    <p className="pm-empty">Ouverture des points…</p>
                  ) : pointCount === 0 ? (
                    <p className="pm-empty">Aucun point.</p>
                  ) : listed.length === 0 ? (
                    <p className="pm-empty">Aucun point ne correspond.</p>
                  ) : null}
                  <ul className="pm-list">
                    {listed.map(({ key, id, data, scope }) => (
                      <li key={key}>
                        <button
                          type="button"
                          onClick={() => focusItem(key)}
                          style={{
                            ["--pin" as string]: data.color ?? PIN_COLORS[0],
                          }}
                        >
                          {data.kind === "model" ? (
                            <img className="pm-list-preview" src={modelPreview(data.model ?? "")} alt="" width={28} height={28} />
                          ) : (
                            <span className="pm-list-mark">
                              <PinGlyph icon={pinIcon(data.icon)} size={14} />
                            </span>
                          )}
                          <span className="pm-list-name">{data.name}</span>
                          {scope === "private" && <MapGlyph name="prive" size={14} />}
                          {data.hidden && <MapGlyph name="masque" size={14} />}
                          {data.link && <MapGlyph name={data.kind === "model" ? "portail" : "lien"} size={14} />}
                          {favPins.includes(`${map.key}/${id}`) && <MapGlyph name="favori" size={14} filled />}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {tab === "notes" && (
                <section aria-labelledby="pm-notes">
                  <h2 id="pm-notes">Mes notes</h2>
                  <AutoText
                    readFirst
                    label="Mes notes sur ce lieu"
                    value={notes?.text ?? ""}
                    rows={14}
                    onSave={(text) =>
                      backend.setDoc(paths.notes(user.uid, map.key), {
                        text,
                        updatedAt: Date.now(),
                      }, { merge: true })
                    }
                  />
                </section>
              )}

              {tab === "mj" && isMj && (
                <>
                  <section aria-labelledby="pm-access">
                    <h2 id="pm-access">Ouverte à</h2>
                    <div className="pm-chips" role="group" aria-labelledby="pm-access">
                      <button type="button" className="pm-chip" aria-pressed={openHere === "all"} onClick={() => toggleOpen("all")}>
                        Toute la table
                      </button>
                      {(characters ?? []).map((c) => (
                        <button key={c.id} type="button" className="pm-chip" aria-pressed={openHere === "all" || openHere.includes(c.id)} disabled={openHere === "all"} onClick={() => toggleOpen(c.id)}>
                          {c.data.identity?.name || c.id}
                        </button>
                      ))}
                    </div>
                  </section>

                  {!isBuiltinMap(map.key) && (
                    <section className="pm-map-admin" aria-label="Rangement">
                      <ParentSelect
                        parents={parentChoices.filter((p) => !blocked.has(p.key))}
                        value={map.parent ?? ""}
                        onChange={(parent) => commit([setCustomList(customList.map((m) => (m.key === map.key ? withParent(m, parent) : m)))], "La carte n'a pas pu être déplacée.")}
                      />
                      {confirm === "map" ? (
                        <div className="pm-flyout-row">
                          <button
                            type="button"
                            className="btn btn-small is-danger"
                            onClick={() => {
                              // les cartes intérieures remontent d'un niveau au lieu de disparaître
                              const list = customList.filter((m) => m.key !== map.key).map((m) => (m.parent === map.key ? withParent(m, map.parent) : m));
                              commit([setCustomList(list), setOpen(map.key, null)], "La carte n'a pas pu être retirée.");
                              const up = ancestors[ancestors.length - 1];
                              if (up) navigate(`/lieux/${up.key}`);
                              else navigate("/", { state: { realm: map.realm } });
                            }}
                          >
                            Retirer « {map.name} »
                          </button>
                          <button type="button" className="btn btn-small" onClick={() => setConfirm(null)}>
                            Garder
                          </button>
                        </div>
                      ) : (
                        <button type="button" className="btn btn-small" onClick={() => setConfirm("map")}>
                          Retirer cette carte
                        </button>
                      )}
                    </section>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </aside>

      {editing && (
        <PinForm
          initial={editing.pin}
          isNew={!editing.item}
          isMj={isMj}
          isPrivate={editing.item?.scope === "private"}
          links={links}
          characters={characterChoices}
          onCancel={() => setEditing(null)}
          onDelete={
            editing.item
              ? () => {
                  deleteItem(editing.item!);
                  setEditing(null);
                }
              : undefined
          }
          onSave={(pin, priv, arrival) => {
            const extra: Change[] = [];
            if (arrival && pin.link?.map) extra.push(returnPassage(pin, pin.link.map, arrival));
            const item = editing.item;
            const oldDest = item?.scope === "shared" ? item.data.link?.map : undefined;
            setEditing(null);
            if (!item || !oldDest || oldDest === pin.link?.map) {
              setSelected(savePin(item, pin, priv, extra));
              return;
            }
            // la destination change : le passage retour créé pour l'ancienne n'a plus lieu d'être (même étape d'annulation)
            setSelected(item.key);
            fail(
              backend.listCollection<Pin>(paths.pins(oldDest)).then((docs) => {
                const orphans = docs.filter((d) => d.data.link?.map === map.key && d.data.name === map.name);
                savePin(item, pin, priv, [...extra, ...orphans.map((d) => ({ path: paths.pin(oldDest, d.id), next: null, prev: d.data }))]);
              }),
              "Le passage n'a pas pu être enregistré.",
            );
          }}
        />
      )}
      {addingMap && (
        <AddMapForm
          realm={map.realm}
          realmName={realmName}
          taken={maps.map((m) => m.key)}
          parents={parentChoices}
          initialParent={map.key}
          initialName={addingMap.name}
          onCancel={() => setAddingMap(null)}
          onSave={(m) => {
            const from = addingMap.from;
            setAddingMap(null);
            // une nouvelle carte est fermée aux joueurs : le MJ l'ouvre quand les personnages y entrent
            const changes = [setCustomList([...customList, m]), setOpen(m.key, [])];
            if (from) {
              // le modèle mène à l'intérieur, et l'intérieur ramène au modèle
              changes.push(returnPassage(from.data, m.key));
              const key = savePin(from, { ...from.data, link: { map: m.key } }, from.scope === "private", changes);
              setSelected(key);
            } else commit(changes, "La carte n'a pas pu être ajoutée.");
          }}
        />
      )}
      {zoneEdit && (
        <ZoneForm
          initial={zoneEdit.draft}
          isNew={!zoneEdit.id}
          characters={characterChoices}
          onCancel={() => setZoneEdit(null)}
          onDelete={
            zoneEdit.id
              ? () => {
                  const s = strokes.find((x) => x.id === zoneEdit.id);
                  if (s)
                    commit(
                      [
                        {
                          path: paths.stroke(map.key, s.id),
                          next: null,
                          prev: s.data,
                        },
                      ],
                      "La zone n'a pas pu être supprimée.",
                    );
                  setZoneEdit(null);
                }
              : undefined
          }
          onSave={(z) => {
            const id = zoneEdit.id ?? newId();
            const prev = strokes.find((x) => x.id === id)?.data ?? null;
            const next: Stroke = {
              kind: "zone",
              name: z.name,
              color: z.color,
              hidden: !!z.hidden,
              ...(z.only?.length && !z.hidden ? { only: z.only } : {}),
              width: 2,
              points: thin(zoneEdit.points, 1),
              createdBy: prev?.createdBy ?? user.email,
            };
            commit([{ path: paths.stroke(map.key, id), next, prev }], "La zone n'a pas pu être enregistrée.");
            setZoneEdit(null);
          }}
        />
      )}
    </div>
  );
}

/** Confirme un envoi le temps d'un regard, puis revient à son état de repos. */
function useSent(): [boolean, () => void] {
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => setSent(false), 2000);
    return () => clearTimeout(t);
  }, [sent]);
  return [sent, () => setSent(true)];
}
function ShowToTable({ onShow }: { onShow(): void }) {
  const [sent, markSent] = useSent();
  return (
    <button
      type="button"
      className="btn"
      onClick={() => {
        onShow();
        markSent();
      }}
    >
      {sent ? "Invitation envoyée" : "Montrer à la table"}
    </button>
  );
}
function ShowViewButton({ onShow }: { onShow(): void }) {
  const [sent, markSent] = useSent();
  const tip = sent ? "Invitation envoyée" : "Montrer cette vue à la table";
  return (
    <button
      type="button"
      className={`pm-tool is-mj${sent ? " is-sent" : ""}`}
      aria-label={tip}
      data-tip={tip}
      onClick={() => {
        onShow();
        markSent();
      }}
    >
      <MapGlyph name="montrer" />
    </button>
  );
}

/** Fiche d'un pion dans le carnet : nom et couleur (PNJ), visibilité, retrait. */
function PionDetail({
  pion,
  isMj,
  mine,
  canEdit,
  onBack,
  onPatch,
  onRemove,
  onShow,
}: {
  onShow?: () => void;
  pion: Pion;
  isMj: boolean;
  mine: boolean;
  canEdit: boolean;
  onBack(): void;
  onPatch(patch: Partial<Pion>): void;
  onRemove(): void;
}) {
  const [name, setName] = useState(pion.name);
  const rename = () => name.trim() && name.trim() !== pion.name && onPatch({ name: name.trim() });
  return (
    <div className="pm-detail" style={{ ["--pin" as string]: pion.color }}>
      <button type="button" className="pm-link" onClick={onBack}>
        <MapGlyph name="retour" size={16} />
        Tout le lieu
      </button>
      <header>
        <span className="pm-pion-mark is-large" aria-hidden="true">
          {pionInitials(pion.name)}
        </span>
        <h2>{pion.name}</h2>
      </header>
      <p className="pm-pion-kind">{pion.npc ? "Personnage non joueur" : mine ? "Ton personnage" : "Personnage de la chronique"}</p>
      {pion.hidden && (
        <p className="pm-hidden-note">
          <MapGlyph name="masque" size={16} />
          Caché aux joueurs
        </p>
      )}
      {isMj && pion.npc && (
        <>
          <label className="field">
            <span className="field-label">Nom</span>
            <input value={name} onChange={(e) => setName(e.target.value)} onBlur={rename} onKeyDown={(e) => e.key === "Enter" && rename()} />
          </label>
          <div className="pm-flyout-row" role="group" aria-label="Couleur du pion">
            {PIN_COLORS.map((c) => (
              <button key={c} type="button" className="pm-swatch" style={{ background: c }} aria-pressed={pion.color === c} aria-label={COLOR_NAME[c] ?? c} title={COLOR_NAME[c]} onClick={() => onPatch({ color: c })} />
            ))}
          </div>
          <label className="check">
            <input type="checkbox" checked={!!pion.hidden} onChange={(e) => onPatch({ hidden: e.target.checked })} />
            Caché aux joueurs
          </label>
        </>
      )}
      {canEdit && (
        <div className="pm-detail-actions">
          {onShow && <ShowToTable onShow={onShow} />}
          <button type="button" className="btn" onClick={onRemove}>
            {mine ? "Retirer mon pion" : "Retirer de la carte"}
          </button>
        </div>
      )}
    </div>
  );
}

function ItemDetail({
  item,
  isMj,
  fav,
  linkLabel,
  onFollow,
  onFav,
  onBack,
  onEdit,
  onPatch,
  onDelete,
  onCreateInside,
  onDeleteWithReturn,
  onShow,
  canEdit,
  audience,
}: {
  /** MJ : les personnages à qui l'élément est révélé, s'il est réservé. */
  audience?: string | null;
  /** MJ : montrer cet élément à la table. */
  onShow?: () => void;
  /** Passage : le supprimer avec son retour sur l'autre carte. */
  onDeleteWithReturn?: () => void;
  item: Item;
  canEdit: boolean;
  isMj: boolean;
  fav: boolean;
  linkLabel: string | null;
  onFollow(): void;
  onFav(): void;
  onBack(): void;
  onEdit(): void;
  onPatch(patch: Partial<Pin>): void;
  onDelete(): void;
  /** MJ : créer la carte de l'intérieur de ce modèle et l'y relier. */
  onCreateInside?: () => void;
}) {
  const { data } = item;
  const [confirm, setConfirm] = useState(false);
  const [size, setSize] = useState(data.size ?? 1);
  useEffect(() => setSize(data.size ?? 1), [data.size]);
  const model = data.kind === "model" ? modelById(data.model) : undefined;
  const isPin = !data.kind || data.kind === "pin";
  const canFav = data.kind !== "label";
  return (
    <div className="pm-detail" style={{ ["--pin" as string]: data.color ?? PIN_COLORS[0] }}>
      <button type="button" className="pm-link" onClick={onBack}>
        <MapGlyph name="retour" size={16} />
        Tout le lieu
      </button>
      <header>
        {model ? (
          <img className="pm-detail-preview" src={modelPreview(model.id)} alt="" width={48} height={48} />
        ) : (
          <span className="pm-list-mark is-large">{isPin ? <PinGlyph icon={pinIcon(data.icon)} size={20} /> : <MapGlyph name="texte" size={20} />}</span>
        )}
        <h2>{data.name}</h2>
        {canFav && (
          <button type="button" className={`pm-tool${fav ? " is-fav" : ""}`} aria-pressed={fav} aria-label="Point favori" data-tip="Point favori" onClick={onFav}>
            <MapGlyph name="favori" filled={fav} />
          </button>
        )}
      </header>

      {(item.scope === "private" || data.hidden) && (
        <p className="pm-hidden-note">
          <MapGlyph name={item.scope === "private" ? "prive" : "masque"} size={16} />
          {item.scope === "private" ? "Visible de toi seul" : "Caché aux joueurs"}
        </p>
      )}
      {audience && !data.hidden && (
        <p className="pm-hidden-note">
          <MapGlyph name="oeil" size={16} />
          Visible de {audience}
        </p>
      )}
      {(data.tags ?? []).length > 0 && (
        <ul className="pm-tags">
          {data.tags!.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
      {data.notes && <p className="pm-desc">{data.notes}</p>}
      {data.link && (data.sealed || !linkLabel) && (
        <p className="pm-hidden-note">
          <MapGlyph name="prive" size={16} />
          Passage scellé
        </p>
      )}
      {isMj && data.link && item.scope === "shared" && (
        <button type="button" className="btn" aria-pressed={!!data.sealed} onClick={() => onPatch({ sealed: !data.sealed })}>
          <MapGlyph name={data.sealed ? "portail" : "prive"} size={16} />
          {data.sealed ? "Ouvrir le passage" : "Sceller le passage"}
        </button>
      )}
      {linkLabel && (
        <button type="button" className="btn" onClick={onFollow}>
          <MapGlyph name={data.kind === "model" ? "portail" : data.link?.map ? "carte" : "lien"} size={16} />
          {linkLabel}
        </button>
      )}

      {onCreateInside && (
        <button type="button" className="btn" onClick={onCreateInside}>
          <MapGlyph name="portail" size={16} />
          Créer l'intérieur
        </button>
      )}

      {model && canEdit && (
        <div className="pm-model-controls">
          <div className="pm-flyout-row" role="group" aria-label="Teinte du modèle">
            <button type="button" className="btn btn-small" aria-pressed={!data.color} onClick={() => onPatch({ color: "" })}>Original</button>
            {PIN_COLORS.map(c => <button type="button" className="pm-swatch" key={c}
              style={{background: c}} aria-label={COLOR_NAME[c] ?? c} aria-pressed={data.color === c}
              onClick={() => onPatch({ color: c })} />)}
          </div>
          <div className="pm-flyout-row">
            <button type="button" className="pm-tool is-mirrored" aria-label="Tourner à gauche" data-tip="Tourner à gauche" onClick={() => onPatch({ rotation: ((data.rotation ?? 0) + 315) % 360 })}>
              <MapGlyph name="tourner" />
            </button>
            <button type="button" className="pm-tool" aria-label="Tourner à droite" data-tip="Tourner à droite" onClick={() => onPatch({ rotation: ((data.rotation ?? 0) + 45) % 360 })}>
              <MapGlyph name="tourner" />
            </button>
            <span className="pm-num">{data.rotation ?? 0}°</span>
          </div>
          <label className="field">
            <span className="field-label">Taille · {Math.round(size * 100)} %</span>
            <input
              type="range"
              min={0.4}
              max={4}
              step={0.1}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              onPointerUp={() => size !== (data.size ?? 1) && onPatch({ size })}
              onKeyUp={() => size !== (data.size ?? 1) && onPatch({ size })}
            />
          </label>
        </div>
      )}

      {isMj && item.scope === "shared" && (
        <button type="button" className="btn" onClick={() => onPatch(data.hidden ? { hidden: false, revealedAt: Date.now() } : { hidden: true })}>
          <MapGlyph name={data.hidden ? "oeil" : "masque"} size={16} />
          {data.hidden ? "Révéler aux joueurs" : "Cacher aux joueurs"}
        </button>
      )}
      {canEdit && (
        <div className="pm-detail-actions">
          {onShow && <ShowToTable onShow={onShow} />}
          <button type="button" className="btn" onClick={onEdit}>
            Modifier
          </button>
          {confirm && onDeleteWithReturn ? (
            <>
              <button type="button" className="btn is-danger" onClick={onDeleteWithReturn}>
                Supprimer avec son retour
              </button>
              <button type="button" className="btn" onClick={onDelete}>
                Supprimer ici seulement
              </button>
            </>
          ) : confirm ? (
            <button type="button" className="btn is-danger" onClick={onDelete}>
              Supprimer « {data.name} »
            </button>
          ) : (
            <button type="button" className="btn" onClick={() => setConfirm(true)}>
              Supprimer
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Zone de texte enregistrée quand on la quitte. */

type Adjustment = { key: string; size: number; rotation: number };

/** Les mouvements restent locaux jusqu’au relâchement, pour une seule étape d’annulation. */
function ModelGrips({ item, scale, width, height, preview, onPreview, onCommit }: {
  item: Item; scale: number; width: number; height: number;
  preview: Adjustment | null; onPreview(value: Adjustment | null): void;
  onCommit(patch: Partial<Pin>): void;
}) {
  const origin = useRef<{x:number; y:number; angle:number; radius:number} | null>(null);
  const { data } = item;
  const size = data.size ?? 1;
  const rotation = data.rotation ?? 0;
  const radius = Math.max(40, modelFootprint(data.model,preview?.size ?? size) * scale / 2 + 22);
  return <>{(["rotation","size"] as const).map(field => {
    const turn = field === "rotation";
    const dx = turn ? 0 : radius;
    const dy = turn ? -radius : 0;
    const label = turn ? "Tourner le modèle" : "Redimensionner le modèle";
    return <button type="button" key={field} className="pm-item pm-grip" title={label} aria-label={label}
      style={{left: data.x*width + dx/scale, top: data.y*height + dy/scale, transform: `translate(-50%, -50%) scale(${1/scale})`}}
      onPointerDown={e => {
        e.stopPropagation();
        const rect = e.currentTarget.getBoundingClientRect();
        const x = rect.left + rect.width/2 - dx, y = rect.top + rect.height/2 - dy;
        origin.current = { x,y, angle: Math.atan2(e.clientY-y,e.clientX-x), radius: Math.hypot(e.clientX-x,e.clientY-y) };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={e => {
        const p = origin.current;
        if (!p || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const x = e.clientX-p.x, y = e.clientY-p.y;
        const angle = (Math.atan2(y,x)-p.angle)*180/Math.PI;
        onPreview({key:item.key, rotation: turn ? (Math.round(rotation+angle)+360)%360 : rotation,
          size: turn ? size : Math.max(.4,Math.min(4,Math.round(size*Math.hypot(x,y)/p.radius*10)/10))});
      }}
      onPointerCancel={() => { origin.current = null; onPreview(null); }}
      onPointerUp={e => {
        e.stopPropagation();
        if (preview?.key === item.key && preview[field] !== (turn ? rotation : size)) onCommit({[field]:preview[field]});
        origin.current = null;
        onPreview(null);
      }}
      onClick={e => {
        if (e.detail === 0) onCommit(turn ? {rotation:(rotation+45)%360} : {size: Math.min(4,size+.1)});
      }}>
      <MapGlyph name={turn ? "tourner" : "recentrer"} />
    </button>;
  })}</>;
}
