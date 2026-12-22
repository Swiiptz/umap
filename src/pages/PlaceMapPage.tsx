import { paintProjection, publicMap, publicMarkers } from "./map/projection";
import { FLIGHT, useMapView } from "./map/useMapView";
import { placeNames } from "./map/placeNames";
import { searchPoints } from "./map/pointSearch";
import { dragPosition } from "./map/pointDrag";
import { fitMap, openingFrame, resizeMap, revealSelection } from "./map/mapFrame";
import { nearbyPoints } from "./map/nearbyPoints";
import { clusterPins } from "./map/clusterPins";
import { recentMaps, restoreStop, saveStop, type MapStop } from "./map/mapNavigation";
import { Ambience } from "./map/Ambience";
import { assetUrl, fold } from "../data/chronique";
import { useFresh, useTableMap } from "./map/useTableMap";
import { MapFinder } from "./map/MapFinder";
import { describeRoute, routeLength } from "./map/mapNavigation";
import { usePreference } from "./map/usePreference";
import { ContextActions, useMapMenu, type MapAction } from "./map/ContextActions";
import { Component, type ReactNode, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { useSession } from "../auth/SessionProvider";
import { useBackend, useDoc } from "../data/BackendProvider";
import { REALMS, isVisible } from "../data/cosmology";
import { characterName } from "../rules/m20";
import { LIVING_MODELS, MODEL_GROUPS, MODELS, modelById, modelFootprint, modelPreview, MODEL_TILT, type ModelGroup } from "../data/models3d";
import {
  PLANES, type Plane, COLOR_NAME,
  HIGHLIGHT_COLORS,
  HIGHLIGHT_WIDTHS,
  PIN_COLORS,
  PIN_ICON_LABEL,
  childMaps,
  isBuiltinMap,
  isRevealed,
  knownAs,
  mapAncestors,
  mapAndDescendants,
  mapTree,
  mapImage, mapTransition, groupOffset,
  newId,
  paths,
  pinIcon,
  pionColor,
  pionInitials,
  pionSeen,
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
import { chroniquePaths, ficheTitle, ficheVisible, kindOf, type Fiche } from "../data/chronique";
import { InChronicle } from "./chronique/InChronicle";
import { NpcPicker, type NpcChoice } from "./map/NpcPicker";
import { MapGlyph, PinGlyph, type UiGlyph } from "../ui/PinGlyph";
import { Dialog, AddMapForm, ParentSelect, PinForm, ZoneForm, type CharacterChoice, type LinkTarget, type ZoneDraft } from "./map/MapForms";
import type { PlacedModel } from "./map/ModelLayer";
import "./place-map.css";
import "./map/mapDetails.css";
import "./map/fieldBook.css";
import "./map/chrome.css";

class ModelBoundary extends Component<{ children: ReactNode; onError(): void },{ failed:boolean }> {
  state = {failed:false};
  static getDerivedStateFromError() { return {failed:true}; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

const ModelLayer = lazy(() => import("./map/ModelLayer"));
const ModelPortrait = lazy(() => import("./map/ModelLayer").then(m => ({ default: m.ModelPortrait })));

type PanelTab = "lieu" | "points" | "notes" | "mj";

// Une référence éphémère au dernier lien de chronique, jamais le contenu de la fiche.
let chronicleOrigin: {entry:string; user:string; map:string; point:string; sheet:0|1|2} | null=null;
type Mode = "mesure" | "groupe" | "explorer" | "pion" | "point" | "texte" | "modele" | "surligner" | "gomme" | "zone" | "brume";
type Scope = "shared" | "private";
type Layer = "traits" | "zones" | "textes" | "modeles" | "prives" | "pnj";
interface Item {
  key: string;
  id: string;
  scope: Scope;
  data: Pin;
}
type Change = { path: string; next: object | null; prev: object | null };
/** Une étape d'annulation : les documents à remettre dans leur état d'avant (null = à supprimer). */
type UndoStep = Change[];

type Tool = {
  mode: Mode;
  label: string;
  /** Nom court, écrit sous l'icône. */
  short: string;
  glyph: UiGlyph;
  key: string;
  mj?: boolean;
};
const TOOL_GROUPS: { name: string; tools: Tool[] }[] = [
  { name: "Parcourir", tools: [
    { mode: "explorer", label: "Explorer", short: "Explorer", glyph: "explorer", key: "V" },
    { mode: "mesure", label: "Mesurer un trajet", short: "Mesurer", glyph: "mesure", key: "D" },
  ] },
  { name: "Placer", tools: [
    { mode: "point", label: "Placer un point", short: "Point", glyph: "point", key: "P" },
    { mode: "pion", label: "Placer un pion", short: "Pion", glyph: "pion", key: "J" },
    { mode: "modele", label: "Poser un modèle 3D", short: "Modèle", glyph: "modele", key: "M" },
    { mode: "texte", label: "Écrire sur la carte", short: "Texte", glyph: "texte", key: "T" },
  ] },
  { name: "Dessiner", tools: [
    { mode: "surligner", label: "Surligner", short: "Surligner", glyph: "surligner", key: "S" },
    { mode: "gomme", label: "Gomme", short: "Gomme", glyph: "gomme", key: "G" },
  ] },
  { name: "Meneur", tools: [
    { mode: "brume", label: "Brouillard", short: "Brouillard", glyph: "brume", key: "B", mj: true },
    { mode: "groupe", label: "Sélection multiple", short: "Sélection", glyph: "groupe", key: "C", mj: true },
    { mode: "zone", label: "Tracer une zone", short: "Zone", glyph: "zone", key: "Z", mj: true },
  ] },
];
const TOOLS = TOOL_GROUPS.flatMap(g => g.tools);
const LAYERS: { id: Layer; label: string }[] = [
  { id: "modeles", label: "Modèles 3D" },
  { id: "textes", label: "Textes" },
  { id: "zones", label: "Zones" },
  { id: "traits", label: "Traits" },
  { id: "prives", label: "Mes points privés" },
  { id: "pnj", label: "PNJ" },
];
const FOG_WIDTHS = [40, 90, 160];
/** Points et pions vivent dans la carte, comme les modèles 3D : leur marque (28 px) couvre environ 24 pixels d'image… */
const PIN_WORLD = 24 / 28;
/** …sans descendre sous 26 pixels d'écran. */
const PIN_MIN_SCREEN = 26 / 28;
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
  const description = useDoc<{ text?: string; scale?: number; ambience?: string; photos?:string[] }>(paths.description(map.key));
  const notes = useDoc<PlaceNotes>(paths.notes(user.uid, map.key));
  const favorites = useDoc<Favorites>(paths.favorites(user.uid));
  const fog = useDoc<Fog>(paths.fog(map.key));
  const unlocked = useDoc<{ list?: string[] }>("shared/unlocked");
  const custom = useDoc<CustomMaps>(paths.customMaps);
  const access = useDoc<MapAccess>(paths.mapAccess);
  const characters = useCollection<{ identity?: { name?: string }; ownerEmail?: string; portrait?: string }>(isMj ? "characters" : null)?.filter((c) => c.id !== user.uid);
  const myCharacter = useDoc<{ identity?: { name?: string }; portrait?: string }>(isMj ? null : `characters/${user.uid}`);
  const pions = useCollection<Pion>(paths.pions);
  /** Ce que le MJ montre à la table : un repère chez les joueurs, sans toucher à leur cadrage. */
  const spot = useFresh(useDoc<Spotlight>(isMj ? null : paths.spotlight), 7000);
  const shownSpot = spot?.map === map.key ? spot : null;
  const journal = useCollection<Fiche>(chroniquePaths.fiches);
  /** Les PNJ de la Chronique que ce lecteur a le droit de connaître. */
  const npcFiches = useMemo(() => (journal ?? []).filter((f) => kindOf(f.data) === "pnj" && ficheVisible(f.data, isMj, user.uid))
    .sort((a, b) => ficheTitle(a.data).localeCompare(ficheTitle(b.data), "fr")), [journal, isMj, user.uid]);
  const ficheOf = (p: Pion) => {
    const f = p.npc && p.fiche ? npcFiches.find((x) => x.id === p.fiche) : undefined;
    return f && (isMj || knownAs(p, ficheTitle(f.data))) ? f : undefined;
  };
  /** MJ : ce que pose l'outil Pion : un nouveau PNJ, un PNJ de la Chronique (`fiche:…`) ou le pion d'un personnage. */
  const [pionChoice, setPionChoice] = useState<string>(isMj ? "npc" : "mine");
  /** Où poser le nouveau PNJ dont on demande le nom. */
  const [newNpc, setNewNpc] = useState<{ x: number; y: number } | null>(null);

  const [adjust, setAdjust] = useState<Adjustment | null>(null);
  const [selection, setSelection] = useState<string[]>([]);
  const [frame, setFrame] = useState<{x:number;y:number;w:number;h:number} | null>(null);
  const [relocating, setRelocating] = useState(false);
  const [groupPending, setGroupPending] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [projector,setProjector]=useState<Window|null>(null);
  const background=useRef<HTMLImageElement>(null);
  const [menuOpen, setMenuOpen] = useState<"table" | "affichage" | null>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const away = (e: PointerEvent) => { if (!(e.target as Element).closest?.(".pm-menu-host")) setMenuOpen(null); };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [menuOpen]);
  const [finder,setFinder]=useState(false);
  const [overviewSize,setOverviewSize]=usePreference("mini-carte",154,[0,266]);
  const [panelSize,setPanelSize]=usePreference("carnet-largeur",336,[300,520]);
  const [route,setRoute]=useState<{x:number;y:number}[]>([]);
  const [realLength,setRealLength]=useState("");
  const [calibrating,setCalibrating]=useState(false);
  const [bookOpen, showBook] = usePreference("carnet", true);
  const [immersive, setImmersive] = useState(false);
  const [sheet, setSheet] = useState<0 | 1 | 2>(0);
  const previousLayout = useRef({ open: true, sheet });
  const gripStart = useRef<number | null>(null);
  const book = useRef<HTMLElement>(null);
  function setBookOpen(open: boolean) {
    showBook(open);
    if (open) setSheet(1);
  }
  function toggleImmersion() {
    if (immersive) {
      showBook(previousLayout.current.open);
      setSheet(previousLayout.current.sheet);
    } else {
      previousLayout.current = { open: bookOpen, sheet };
      showBook(false);
      setToolsOpen(false);
      setMenuOpen(null);
    }
    setImmersive(!immersive);
    viewport.current?.focus({preventScroll:true});
  }
  const [hoverModel, setHoverModel] = useState<string | null>(null);
  const [imageState, setImageState] = useState<"loading" | "ready" | "failed">("loading");
  const [mode, setMode] = useState<Mode>("explorer");
  // sur petit écran, la palette se replie une fois le modèle choisi pour laisser voir la carte
  useEffect(()=>{if(mode!=="mesure"){setRoute([]);setCalibrating(false);setRealLength("");}},[mode]);
  const [anchor,setAnchor] = useState<{x:number;y:number}|null>(null);
  useEffect(() => { if (mode !== "modele") setAnchor(null); }, [mode]);
  const [paletteOpen, setPaletteOpen] = useState(true);
  const [hlColor, setHlColor] = useState(HIGHLIGHT_COLORS[0]);
  const [hlWidth, setHlWidth] = useState(HIGHLIGHT_WIDTHS[1]);
  const [fogWidth, setFogWidth] = useState(FOG_WIDTHS[1]);
  const [coverFog, setCoverFog] = useState(false);
  const [animatePawns, setAnimatePawns] = usePreference("pions-animes", true);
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
  useLayoutEffect(() => {
    if (book.current) book.current.scrollTop = 0;
    if (selected) setSheet(1);
  }, [selected]);
  const [editing, setEditing] = useState<{
    privateNote?: boolean;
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
  const [previewKey, setPreviewKey] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [beacon, setBeacon] = useState<{ x: number; y: number; at: number } | null>(null);
  const [undo, setUndo] = useState<UndoStep[]>([]);
  const [redo, setRedo] = useState<UndoStep[]>([]);
  const [help, setHelp] = useState(false);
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
      setRedo([]);
      setUndo((u) => [...u.slice(-49), changes]);
      fail(Promise.all(changes.map((c) => (c.next ? backend.setDoc(c.path, c.next) : backend.deleteDoc(c.path)))), message);
    },
    [backend, fail],
  );
  const undoLast = useCallback(() => {
    const step = undo[undo.length - 1];
    if (!step) return;
    setUndo(undo.slice(0, -1));
    setRedo(list => [...list, step]);
    const restored = step.find(change => change.path.startsWith(paths.pins(map.key)+"/"))?.prev as Pin | null;
    if (restored) setBeacon({x:restored.x,y:restored.y,at:Date.now()});
    fail(Promise.all([...step].reverse().map((c) => (c.prev ? backend.setDoc(c.path, c.prev) : backend.deleteDoc(c.path)))), "L'annulation n'a pas abouti.");
  }, [undo, backend, fail, map.key]);
  const redoLast = () => {
    const step = redo.at(-1);
    if (!step) return;
    setRedo(redo.slice(0, -1));
    setUndo(list => [...list, step]);
    fail(Promise.all(step.map(c => c.next ? backend.setDoc(c.path, c.next) : backend.deleteDoc(c.path))), "Le rétablissement a échoué.");
  };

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

  const accessible = useMemo(
    () =>
      items.filter(({ data, scope }) => {
        if (data.hidden && !isMj) return false;
        if (!isMj && !seenBy(data.only, user.uid)) return false;
        if (!isMj && scope !== "private" && (fog === undefined || !isRevealed(fog, data.x * W, data.y * H))) return false;
        return true;
      }),
    [items, isMj, fog, W, H, user.uid],
  );
  const visible = useMemo(
    () => accessible.filter(({ data, scope }) => {
        if (scope === "private" && hiddenLayers.has("prives")) return false;
        if (data.kind === "label") return !hiddenLayers.has("textes");
        if (data.kind === "model") return !hiddenLayers.has("modeles");
        if (plane && !(data.planes?.length ? data.planes.includes(plane) : plane==="Physique")) return false;
        return !hiddenIcons.has(pinIcon(data.icon));
      }),
    [accessible, hiddenIcons, hiddenLayers, plane],
  );
  useEffect(() => {
    setSelection([]);
    setFrame(null);
    setRelocating(false);
    if (mode === "groupe") setSelected(null);
  }, [mode]);
  const group = visible.filter(i => isMj && i.scope === "shared" && !i.data.locked && selection.includes(i.key));
  const transformGroup = async (target?: {x:number;y:number},axis?:"x"|"y",hidden=true) => {
    if (groupPending || !group.length || !isMj) return;
    const entries = new Map(group.map(i => [paths.pin(map.key,i.id),i.data]));
    const points = group.map(i => i.data);
    const delta = target ? groupOffset(points,target) : null;
    const center = axis ? points.reduce((sum,p)=>sum+p[axis],0)/points.length : 0;
    const step: UndoStep = [];
    setGroupPending(true);
    setError("");
    try {
      await backend.modifyDoc<Pin>([...entries.keys()], (data,path) => {
        const original = entries.get(path);
        if (!data || data.locked || !original || original.x !== data.x || original.y !== data.y)
          throw new Error("La sélection a changé.");
        const patch = { ...(axis ? {[axis]:center} : delta ? {x:data.x+delta.x,y:data.y+delta.y} : hidden ? {hidden:true} : {hidden:false,revealedAt:Date.now()}),
          updatedBy:user.email, updatedAt:Date.now() };
        step.push({path,prev:data,next:{...data,...patch}});
        return patch;
      });
      setRedo([]);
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
  const characterChoices: CharacterChoice[] = (characters ?? []).map((c) => ({ id: c.id, name: characterName(c.data) }));
  const audienceOf = (only?: string[]) => (only?.length ? only.map((id) => characterChoices.find((c) => c.id === id)?.name ?? "Joueur sans fiche").join(", ") : null);
  const lines = strokes.filter((s) => s.data.kind !== "zone" && !hiddenLayers.has("traits"));
  const selectedItem = visible.find((i) => i.key === selected);
  // pions de cette carte. Un joueur ne voit ni les PNJ cachés ni ceux restés dans le brouillard
  const here = (pions ?? []).filter(({ data }) => data.map === map.key && pionSeen(data, map, fog, isMj));
  const npcChoices: NpcChoice[] = !isMj
    // un joueur : les PNJ connus de toute la table, sauf ceux qu'il voit déjà ici sous le pion d'un autre
    ? npcFiches.filter((f) => !f.data.only?.length && !here.some((p) => p.data.by !== user.uid && ficheOf(p.data)?.id === f.id))
    : npcFiches.map((f) => {
    const at = pions?.find((p) => p.data.fiche === f.id)?.data.map;
    const faction = journal?.find((x) => x.id === f.data.faction);
    return { ...f, faction: faction && ficheTitle(faction.data),
      where: at === map.key ? "ici" : maps.find((m) => m.key === at)?.name };
  });
  const selectedPion = here.find((p) => `pion:${p.id}` === selected);
  const myPion = pions?.find((p) => p.id === user.uid);

  // l'éclat de révélation : un élément qui apparaît pendant qu'un joueur regarde la carte
  const seen = useRef<Set<string> | null>(null);
  const [revealing, setRevealing] = useState<Set<string>>(new Set());
  const shownKeys = JSON.stringify([
    ...visible.filter((i) => i.key.startsWith("s:")).map((i) => i.key),
    ...here.filter((p) => p.data.npc && p.data.by !== user.uid).map((p) => `pion:${p.id}`),
    ...zones.filter((z) => z.data.points?.length && isRevealed(fog, ...centroid(z.data.points))).map((z) => `zone:${z.id}`),
    // chaque tracé qui ouvre le brouillard
    ...(fog?.reveals ?? []).flatMap((r, i) => r.cover ? [] : [`fog:${i}`]),
  ]);
  // avant l'affichage : l'élément ne doit pas apparaître d'un coup, puis s'animer
  useLayoutEffect(() => {
    if (sharedPins === undefined || fog === undefined || pions === undefined) return;
    const now = JSON.parse(shownKeys) as string[];
    const before = seen.current;
    seen.current = new Set(now);
    if (!before || isMj) return;
    const fresh = now.filter((k) => !before.has(k));
    if (fresh.length) setRevealing(new Set(fresh));
  }, [shownKeys, sharedPins, fog, pions, isMj]);
  useEffect(() => {
    if (!revealing.size) return;
    const timer = setTimeout(() => setRevealing(new Set()), 2200);
    return () => clearTimeout(timer);
  }, [revealing]);

  // brouillard levé d'un coup : le voile reste le temps de se dissiper, jamais à l'ouverture de la carte
  const wasFogged = useRef(false);
  const [lifting, setLifting] = useState(false);
  useLayoutEffect(() => {
    if (fog === undefined) return;
    const lifted = wasFogged.current && !fog?.enabled;
    wasFogged.current = !!fog?.enabled;
    setLifting(lifted);
    if (!lifted) return;
    const timer = setTimeout(() => setLifting(false), 1200);
    return () => clearTimeout(timer);
  }, [fog?.enabled, fog === undefined]);

  // ---------------------------------------------------------------- vue : déplacer et zoomer
  const viewport = useRef<HTMLDivElement>(null);
  const { view, setView, stop, target: cameraTarget } = useMapView();
  // échelle propre des points et des pions dans la carte, et celle qui garde leurs noms lisibles à taille fixe
  const pinK = Math.min(1.55/view.s,Math.max(PIN_WORLD, PIN_MIN_SCREEN / view.s));
  const nameK = 1 / (pinK * view.s);
  const resizeAnchor = useRef<{ x:number; y:number } | null>(null);
  useLayoutEffect(() => {
    const point = selectedItem?.data ?? selectedPion?.data;
    resizeAnchor.current = point && bookOpen && !movingPin && !(live.following && live.frame)
      ? { x: point.x * W, y: point.y * H } : null;
  });
  const [box, setBox] = useState({ w: 1, h: 1 });
  const fit = useRef(1);
  const touched = useRef(false);
  const memory = "umbra-map-"+backend.kind+"-"+user.uid+"-"+map.key;
  const recentKey = `umbra-recent-maps-${backend.kind}-${user.uid}`;
  const [recent] = useState(() => {
    try { return recentMaps(JSON.parse(sessionStorage.getItem(recentKey) ?? "[]"), map.key); }
    catch { return [map.key]; }
  });
  useEffect(() => {
    try { sessionStorage.setItem(recentKey, JSON.stringify(recent)); } catch { /* Stockage facultatif. */ }
  }, [recent, recentKey]);
  const visits = recent.slice(1).flatMap(key => maps.filter(m => m.key === key));
  const [past, setPast] = useState<MapStop[]>([]);
  const [future, setFuture] = useState<MapStop[]>([]);
  const snapshot = () => saveStop(cameraTarget.current, box.w, box.h, fit.current, selected);
  const live=useTableMap(map.key,isMj,snapshot);
  useEffect(()=>{
    const ping=live.ping;
    if(ping)setBeacon(ping);
  },[live.ping]);
  useEffect(()=>{
    if(!live.following || !live.frame?.view)return;
    touched.current=true;
    setView(restoreStop(live.frame.view,box.w,box.h,fit.current),360);
  },[live.following,live.frame,box,setView]);
  const recordView = () => {
    const frame = snapshot();
    setPast(list => [...list.slice(-29), frame]);
    setFuture([]);
  };
  const revisit = (forward: boolean) => {
    const list = forward ? future : past;
    const entry = list[list.length - 1];
    if (!entry) return;
    const current = snapshot();
    (forward ? setPast : setFuture)(stack => [...stack, current]);
    (forward ? setFuture : setPast)(stack => stack.slice(0, -1));
    touched.current = true;
    setView(restoreStop(entry, box.w, box.h, fit.current), FLIGHT);
    setSelected(visible.some(i => i.key === entry.key) || here.some(p => "pion:" + p.id === entry.key) ? entry.key : null);
    setToolsOpen(false);
  };
  const lastView = useRef(view);
  useLayoutEffect(()=>{lastView.current=view;},[view]);
  /** Ajuste la carte à la zone visible, en laissant la place du rail d'outils. */
  const recenter = useCallback((ease = false) => {
    const el = viewport.current;
    if (!el || el.clientWidth < 2) return;
    const mobile = matchMedia("(max-width: 900px)").matches;
    const size = { w: el.clientWidth, h: el.clientHeight };
    const frame = fitMap(size, { w: W, h: H }, mobile);
    fit.current = frame.s;
    // le bouton de recentrage montre toute la carte ; l'ouverture sur téléphone, elle, remplit l'écran
    setView(!ease && mobile && size.h > size.w ? openingFrame(size, { w: W, h: H }) : frame, ease && FLIGHT);
  }, [W, H, setView]);
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    recenter();
    try {
      const v=JSON.parse(sessionStorage.getItem(memory)??localStorage.getItem(memory)??"null");
      if(v && v.W===W && v.H===H && [v.x,v.y,v.zoom].every(Number.isFinite) && v.zoom>0 && v.zoom<1000) {
        const s=matchMedia("(max-width: 900px)").matches && v.mobileWidth===el.clientWidth &&
          Number.isFinite(v.scale) && v.scale>0 ? v.scale : fit.current*v.zoom;
        touched.current=true;
        setView({s,x:el.clientWidth/2-v.x*s,y:el.clientHeight/2-v.y*s});
      }
    } catch { /* Stockage local indisponible. */ }
    const remember=()=>{
      try {
        if(!touched.current) return;
        const {x,y,s}=lastView.current;
        if(!el.clientWidth || !el.clientHeight) return;
        const saved=JSON.stringify({
          W,H,x:(el.clientWidth/2-x)/s,y:(el.clientHeight/2-y)/s,zoom:s/fit.current,
          ...(matchMedia("(max-width: 900px)").matches && {mobileWidth:el.clientWidth,scale:s}),
        });
        sessionStorage.setItem(memory,saved);
        localStorage.setItem(memory,saved);
      } catch { /* Stockage local indisponible. */ }
    };
    window.addEventListener("pagehide",remember);
    let before = { w: el.clientWidth, h: el.clientHeight };
    let settled = false;
    const ro = new ResizeObserver(() => {
      const after = { w: el.clientWidth, h: el.clientHeight };
      if (!after.w || !after.h) return;
      setBox(after);
      const drawerResize = settled && after.w === before.w && after.h !== before.h && matchMedia("(max-width: 900px)").matches;
      if (!touched.current && !drawerResize) recenter();
      else if (before.w !== after.w || before.h !== after.h) {
        const next = fitMap(after, { w: W, h: H }, matchMedia("(max-width: 900px)").matches);
        const resized = resizeMap(cameraTarget.current, before, after, fit.current, drawerResize ? fit.current : next.s);
        setView(resizeAnchor.current && matchMedia("(max-width: 900px)").matches
          ? revealSelection(resized, after, resizeAnchor.current) : resized);
        fit.current = next.s;
      }
      settled = true;
      before = after;
    });
    ro.observe(el);
    return () => {remember();window.removeEventListener("pagehide",remember);ro.disconnect();};
  }, [recenter,memory,W,H,setView,cameraTarget]);

  // arrivée par un passage : la carte s'ouvre centrée sur le passage qui ramène d'où l'on vient
  const location = useLocation();
  const arrived = useRef(false);
  const resetFraming=()=>{
    touched.current=false;
    try {
      sessionStorage.setItem(memory,"null");
      localStorage.removeItem(memory);
    } catch { /* Stockage facultatif. */ }
    recenter(true);
  };
  useLayoutEffect(()=>{
    const origin=chronicleOrigin;
    if(!origin || location.key!==origin.entry || origin.user!==user.uid || origin.map!==map.key ||
       sharedPins===undefined || fog===undefined || notes===undefined) return;
    chronicleOrigin=null;
    if(!visible.some(i=>i.key===origin.point)) return;
    arrived.current=true;
    setSelected(origin.point);
    showBook(true);
    const id=requestAnimationFrame(()=>{
      setSheet(origin.sheet||1);
      document.getElementById("pm-point-back")?.focus({preventScroll:true});
    });
    return ()=>cancelAnimationFrame(id);
  },[location.key,user.uid,map.key,sharedPins,fog,notes,visible]);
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
    }, true);
    setBeacon({x:target.data.x,y:target.data.y,at:Date.now()});
    setSelected(target.key);
  }, [location.state, sharedPins, fog, notes, visible, setView, W, H]);

  // depuis la fiche d'un PNJ : l'outil Pion est prêt à le poser
  useEffect(() => {
    const id = (location.state as { place?: string } | null)?.place;
    if (!id || !isMj) return;
    setPionChoice(`fiche:${id}`);
    setMode("pion");
    void navigate(".", { replace: true, state: null });
  }, [location.state, isMj, navigate]);

  // le MJ montre un lieu à la table : la vue se centre dessus, avec un signal qui s'éteint
  const lastFocus = useRef(0);
  useEffect(() => {
    const f = (location.state as { focus?: Spotlight } | null)?.focus;
    const el = viewport.current;
    if (!f || f.map !== map.key || f.at <= lastFocus.current || !el || sharedPins === undefined || fog === undefined || notes === undefined) return;
    lastFocus.current = f.at;
    touched.current = true;
    const s = fit.current * f.zoom;
    setView({ s, x: el.clientWidth / 2 - f.x * W * s, y: el.clientHeight / 2 - f.y * H * s }, FLIGHT);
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
  const overviewGrip = useRef<{ id: number; dx: number; dy: number } | null>(null);
  const overviewPoint = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };
  const navigateOverview = (x: number, y: number) => {
    touched.current = true;
    setView({ s: view.s,
      x: box.w / 2 - Math.max(0, Math.min(1, x)) * W * view.s,
      y: box.h / 2 - Math.max(0, Math.min(1, y)) * H * view.s,
    });
  };
  const positionToolTip = (target: EventTarget | null) => {
    const tool = target instanceof Element ? target.closest<HTMLElement>("[data-tip]") : null;
    if (!tool) return;
    const rect = tool.getBoundingClientRect();
    tool.style.setProperty("--tip-x", rect.right + 14 + "px");
    tool.style.setProperty("--tip-y", rect.top + rect.height / 2 + "px");
  };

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
    const { parent: _old, floor, ...rest } = m;
    return parent ? { ...rest, parent, ...(floor && {floor}) } : rest;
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
    delete back.ficheIds;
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
    if (e.button !== 0) return;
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
    if (mode === "brume" && fogOn) setStroke({ kind: "fog", points: [p] });
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if(live.casting)live.pointer.current=clampRel(toImage(e.clientX,e.clientY));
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
      const found = visible.filter(i => i.scope === "shared" && !i.data.locked &&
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
        reveals: [...(fog?.reveals ?? []), { w: fogWidth, p: pts.flatMap((p) => [p.x, p.y]), ...(coverFog && {cover:true}) }],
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
    if (movingPin) {
      if (e.button === 0 && p.x >= 0 && p.y >= 0 && p.x <= W && p.y <= H) {
        setMoveDraft({ ...movingPin, ...rel });
        moveBar.current?.focus({ preventScroll: true });
      }
      return;
    }
    if(mode==="mesure"){
      if(p.x>=0 && p.y>=0 && p.x<=W && p.y<=H)setRoute(r=>[...r,p]);
      return;
    }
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
    pointerId: number;
    grip: { x: number; y: number };
    origin: { x: number; y: number };
    preview: boolean;
    moved: boolean;
    sx: number;
    sy: number;
  } | null>(null);
  /** Un joueur ne touche qu'à ce qu'il a posé lui-même ; le MJ à tout. */
  const owns = (item: Item) => isMj || item.scope === "private" || item.data.createdBy === user.email;
  const canEdit = (item: Item) => owns(item) && !item.data.locked;
  const [moveDraft, setMoveDraft] = useState<{
    key: string; fromX: number; fromY: number; x: number; y: number;
  } | null>(null);
  const moveBar = useRef<HTMLDivElement>(null);
  const pawnTarget = moveDraft && selectedPion && moveDraft.key==="pion:"+selectedPion.id &&
    (isMj || selectedPion.id===user.uid) && selectedPion.data.x===moveDraft.fromX && selectedPion.data.y===moveDraft.fromY
    ? selectedPion : null;
  const moveTarget = moveDraft && selectedItem?.key === moveDraft.key && canEdit(selectedItem)
    && selectedItem.data.x === moveDraft.fromX && selectedItem.data.y === moveDraft.fromY
    ? selectedItem : pawnTarget;
  const movingPin = moveTarget ? moveDraft : null;
  const menu = useMapMenu(!movingPin && mode === "explorer" && !editing && !zoneEdit);
  useLayoutEffect(() => {
    if (!menu.target) return;
    stop();
    itemPointer.current = null;
    gesture.current = null;
    pointers.current.clear();
    setDrag(null);
    setMenuOpen(null);
    setToolsOpen(false);
  }, [menu.target, stop]);
  const changed = movingPin && (movingPin.x !== movingPin.fromX || movingPin.y !== movingPin.fromY);
  useEffect(() => {
    if (moveDraft && !moveTarget) {
      setMoveDraft(null);
      setError("Déplacement annulé. Le point a changé ou n’est plus disponible.");
    }
  }, [moveDraft, moveTarget]);
  useLayoutEffect(() => {
    if (movingPin) moveBar.current?.focus({ preventScroll: true });
  }, [movingPin?.key]);
  const finishMove = (save: boolean) => {
    if (save && changed && movingPin && moveTarget) {
      const position={x:movingPin.x,y:movingPin.y};
      if("scope" in moveTarget)updateItem(moveTarget,position);
      else updatePion(moveTarget.id,moveTarget.data,position);
    }
    setMoveDraft(null);
    requestAnimationFrame(() => document.getElementById("pm-move-point")?.focus());
  };
  const canPreviewDrag = (item: Item) =>
    mode === "explorer" && selected === item.key && canEdit(item) &&
    (!item.data.kind || item.data.kind === "pin");
  const originMark = movingPin && changed
    ? { x: movingPin.fromX, y: movingPin.fromY }
    : selectedItem && drag?.key === selectedItem.key && canPreviewDrag(selectedItem)
      ? selectedItem.data : null;
  const canDrag = (item: Item) =>
    canEdit(item) &&
    ((mode === "point" && (!item.data.kind || item.data.kind === "pin")) || (mode === "texte" && item.data.kind === "label") || (mode === "modele" && item.data.kind === "model"));
  // ---------------------------------------------------------------- pions
  const canMovePion = (id: string) => isMj || id === user.uid || pions?.find((p) => p.id === id)?.data.by === user.uid;
  const pionChange = (id: string, next: Pion | null): Change => ({ path: paths.pion(id), next, prev: pions?.find((p) => p.id === id)?.data ?? null });
  /** L'entrée d'un PNJ dans la Chronique : cachée si le MJ la crée, publique si c'est un joueur. Sa fiche de jeu se crée à part. */
  const createEntry = async (title: string) => {
    const id = newId();
    await backend.setDoc<Fiche>(chroniquePaths.fiche(id), { kind: "pnj", title, body: "", hidden: isMj, only: [], createdBy: user.uid, createdAt: Date.now(), updatedAt: Date.now() });
    return id;
  };
  /** Un nouveau PNJ : son entrée d'abord, puis son pion. Annuler retire le pion, jamais l'entrée, où l'on a pu écrire. */
  const placeNewNpc = (at: { x: number; y: number }, name: string, shown: boolean) => {
    setNewNpc(null);
    fail(createEntry(name).then((fiche) => {
      const id = newId();
      commit([pionChange(id, { map: map.key, x: at.x, y: at.y, updatedAt: Date.now(), name, color: PIN_COLORS[PIN_COLORS.length - 1], npc: true, fiche, ...(isMj ? (shown ? {} : { hidden: true }) : { by: user.uid }) })], "Le pion n'a pas pu être posé.");
      setSelected(`pion:${id}`);
    }), "Le PNJ n'a pas pu être créé.");
  };
  /** Pose (ou déplace ici) le pion choisi : le sien pour un joueur ; un PNJ ou un personnage pour le MJ. */
  const placePion = (at: { x: number; y: number }, choice = pionChoice) => {
    const pos = { map: map.key, x: at.x, y: at.y, updatedAt: Date.now() };
    if (!isMj && choice !== "mine" && !isRevealed(fog, at.x * W, at.y * H)) {
      setError("Cet endroit est encore dans le brouillard.");
      return;
    }
    if (choice === "mine") {
      const name = myCharacter?.identity?.name || user.email.split("@")[0];
      commit([pionChange(user.uid, { ...pos, name, color: myPion?.data.color ?? pionColor(user.uid) })], "Ton pion n'a pas pu être posé.");
      setSelected(`pion:${user.uid}`);
      return;
    }
    if (choice === "npc") {
      setNewNpc(at);
      return;
    }
    if (choice.startsWith("fiche:")) {
      const f = npcFiches.find((x) => `fiche:${x.id}` === choice);
      if (!f) return;
      // un PNJ de la Chronique n'a qu'un pion : le reposer le déplace, d'une carte à l'autre s'il le faut
      const old = pions?.find((p) => p.data.fiche === f.id && (isMj || p.data.by === user.uid));
      const id = old?.id ?? newId();
      const secret = f.data.hidden || !!f.data.only?.length;
      commit([pionChange(id, old ? { ...old.data, ...pos } : {
        ...pos, name: ficheTitle(f.data), color: PIN_COLORS[PIN_COLORS.length - 1], npc: true, fiche: f.id, ...(secret ? { hidden: true } : {}), ...(isMj ? {} : { by: user.uid }),
      })], "Le pion n'a pas pu être posé.");
      setSelected(`pion:${id}`);
      return;
    }
    const c = characters?.find((x) => x.id === choice);
    const prev = pions?.find((p) => p.id === choice)?.data;
    commit([pionChange(pionChoice, { ...pos, name: prev?.name ?? characterName(c?.data), color: prev?.color ?? pionColor(pionChoice) })], "Le pion n'a pas pu être posé.");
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
    recordView();
    touched.current = true;
    setView((v) => {
      const s = Math.max(v.s, fit.current * 2.2);
      return { s, x: el.clientWidth / 2 - p.data.x * W * s, y: el.clientHeight / 2 - p.data.y * H * s };
    }, FLIGHT);
  };
  const setFogEnabled = (enabled: boolean) =>
    commit([{ path: paths.fog(map.key), next: { ...(fog ?? {}), enabled }, prev: fog ?? null }], "Le brouillard n'a pas pu être enregistré.");
  /** MJ : fait apparaître un repère à cet endroit chez les joueurs connectés. */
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

  const portraitFor = (id:string,data:Pion) => {
    const src = data.portrait || (id===user.uid && myCharacter?.portrait) || characters?.find(c=>c.id===id)?.data.portrait || ficheOf(data)?.data.image;
    return <>{pionInitials(data.name)}{src && <img src={assetUrl(src)} alt="" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true;}}/>}</>;
  };
  const pionHandlers = (id: string, data: Pion) => {
    const key = `pion:${id}`;
    return {
      onPointerDown: (e: ReactPointerEvent<HTMLElement>) => onItemDown(e, key, data),
      onLostPointerCapture: cancelItemDrag,
      onPointerCancel: cancelItemDrag,
      onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
        const p = itemPointer.current;
        if (!p || p.pointerId !== e.pointerId || p.key !== key || !canMovePion(id) || (mode !== "explorer" && mode !== "pion")) return;
        if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 4) p.moved = true;
        if (p.moved) setDrag({ key, ...clampRel(toImage(e.clientX, e.clientY)) });
      },
      onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
        const p = itemPointer.current;
        if (!p || p.pointerId !== e.pointerId || p.key !== key) return;
        itemPointer.current = null;
        if (p?.moved && drag?.key === key) {
          updatePion(id, data, { x: drag.x, y: drag.y });
          setTimeout(() => setDrag(current => current === drag ? null : current), 250);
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

  const cancelItemDrag = (e: ReactPointerEvent<HTMLElement>) => {
    if (itemPointer.current?.pointerId !== e.pointerId) return;
    itemPointer.current = null;
    setDrag(null);
  };
  const normalizedPointer = (e: ReactPointerEvent<HTMLElement>) => {
    const at = toImage(e.clientX, e.clientY);
    return { x: at.x / W, y: at.y / H };
  };
  const onItemDown = (e: ReactPointerEvent<HTMLElement>, key: string, origin: { x: number; y: number }, preview = false) => {
    e.stopPropagation();
    if (!e.isPrimary || e.button !== 0) return;
    // Un élément supprimé à distance peut disparaître avant la fin de la capture.
    if (itemPointer.current) setDrag(null);
    stop();
    e.currentTarget.setPointerCapture(e.pointerId);
    itemPointer.current = { key, pointerId: e.pointerId, origin: { x: origin.x, y: origin.y },
      grip: normalizedPointer(e), preview, moved: false, sx: e.clientX, sy: e.clientY };
  };
  const onItemMove = (e: ReactPointerEvent<HTMLElement>, item: Item) => {
    const p = itemPointer.current;
    if (!p || p.pointerId !== e.pointerId || p.key !== item.key || !(p.preview ? canPreviewDrag(item) : canDrag(item))) return;
    if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 4) p.moved = true;
    if (p.moved) setDrag({ key: item.key, ...dragPosition(p.origin, p.grip, normalizedPointer(e)) });
  };
  const onItemUp = (e: ReactPointerEvent<HTMLElement>, item: Item) => {
    const p = itemPointer.current;
    if (!p || p.pointerId !== e.pointerId || p.key !== item.key) return;
    itemPointer.current = null;
    if (p.moved) {
      setDrag(null);
      if (item.data.x !== p.origin.x || item.data.y !== p.origin.y) {
        setError("Le point a été déplacé entre-temps. Sa nouvelle position est conservée.");
        return;
      }
      const position = dragPosition(p.origin, p.grip, normalizedPointer(e));
      if (position.x === p.origin.x && position.y === p.origin.y) return;
      if (p.preview && canPreviewDrag(item)) {
        setMoveDraft({ key: item.key, fromX: p.origin.x, fromY: p.origin.y, ...position });
      } else if (!p.preview && canDrag(item)) {
        updateItem(item, position);
      }
      return;
    }
    setSelected(item.key);
  };
  const itemHandlers = (item: Item) => ({
    "data-map-key": item.key,
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => onItemDown(e, item.key, item.data, canPreviewDrag(item)),
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => onItemMove(e, item),
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => onItemUp(e, item),
    onLostPointerCapture: cancelItemDrag,
    onPointerCancel: cancelItemDrag,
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
    const it = visible.find((i) => i.key === key);
    const el = viewport.current;
    if (!it || !el) return;
    recordView();
    setSelected(key);
    touched.current = true;
    setView((v) => {
      const s = Math.max(v.s, fit.current * 2.2);
      return {
        s,
        x: el.clientWidth / 2 - it.data.x * W * s,
        y: el.clientHeight / 2 - it.data.y * H * s,
      };
    }, FLIGHT);
  };

  const openPointSearch = () => {
    setToolsOpen(false);
    setFinder(true);
  };
  // ---------------------------------------------------------------- clavier
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (editing || zoneEdit || menu.target || help || finder) return;
      const t = e.target as HTMLElement;
      if (t.closest?.("input:not([type=checkbox], [type=range]), textarea, select, dialog")) return;
      if (itemPointer.current && e.key === "Escape") {
        e.preventDefault();
        itemPointer.current = null;
        setDrag(null);
        return;
      }
      if (menuOpen && e.key === "Escape") {
        e.preventDefault();
        setMenuOpen(null);
        document.getElementById("pm-menu-" + menuOpen)?.focus();
        return;
      }
      if (movingPin) {
        if (e.key === "Escape") {
          e.preventDefault();
          finishMove(false);
        } else if (e.key === "Enter" && !t.closest("button, a")) {
          e.preventDefault();
          if (changed) finishMove(true);
        } else if (e.key.startsWith("Arrow") && !e.altKey && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          const step = (e.shiftKey ? 10 : 1) / view.s;
          const dx = Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
          const dy = Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp");
          setMoveDraft({ ...movingPin, ...clampRel({
            x: movingPin.x * W + step * dx, y: movingPin.y * H + step * dy,
          }) });
        }
        return;
      }
      if (e.key === "?") { e.preventDefault(); setHelp(true); return; }
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))) {
        e.preventDefault(); redoLast(); return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undoLast();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.toLowerCase() === "i" && mode === "explorer" && !e.repeat && !drag) {
        toggleImmersion();
        return;
      }
      if (e.key === "Escape" && immersive) {
        toggleImmersion();
        return;
      }
      if (immersive && e.key !== "/") return;
      if (e.key === "/" && mode === "explorer") {
        e.preventDefault();
        openPointSearch();
        return;
      }
      if (e.key === "Escape") {
        if (mode==="mesure"){setMode("explorer");return;}
        if (toolsOpen) { setToolsOpen(false); return; }
        if (zoneDraft.length) setZoneDraft([]);
        else if (selected) setSelected(null);
        else setMode("explorer");
        return;
      }
      if (e.key === "Enter" && mode === "zone" && zoneDraft.length >= 3) return closeZone(zoneDraft);
      if (e.key === "Delete" && selectedItem && canEdit(selectedItem)) {
        e.preventDefault();
        if (!e.repeat) {
          setBookOpen(true);
          requestAnimationFrame(() => document.getElementById("pm-remove-start")?.click());
        }
        return;
      }
      if (e.key === "Delete" && selectedPion && canMovePion(selectedPion.id)) return removePion(selectedPion.id);
      const tool = TOOLS.find((x) => x.key.toLowerCase() === e.key.toLowerCase() && (isMj || !x.mj));
      if (tool) {
        setMenuOpen(null);
        setPaletteOpen(true);
        setToolsOpen(false);
        setMode(tool.mode);
        if (tool.mode === "mesure") setSelected(null);
        setZoneDraft([]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // ---------------------------------------------------------------- favoris, liens
  const favMaps = favorites?.maps ?? [];
  const favPins = useMemo(() => favorites?.pins ?? [], [favorites?.pins]);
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
  const iconsPresent = [...new Set(accessible.filter((i) => !i.data.kind || i.data.kind === "pin").map((i) => pinIcon(i.data.icon)))];
  const listed = useMemo(() => searchPoints(visible.filter(i => i.data.kind !== "label"), query), [visible, query]);
  useEffect(() => setPreviewKey(null), [tab, selected, listed]);
  const preview = tab === "points" && !selected ? previewKey : null;
  const searchOrigin = useRef<string | null>(null);
  const openResult = (key: string) => {
    searchOrigin.current = key;
    focusItem(key);
  };
  useLayoutEffect(() => {
    const origin = searchOrigin.current;
    if (!origin) return;
    if (selected === origin) {
      document.getElementById("pm-point-back")?.focus();
      return;
    }
    searchOrigin.current = null;
    if (!selected && tab === "points") {
      (document.getElementById(`pm-result-${origin}`) ?? document.getElementById("pm-search"))?.focus();
    }
  }, [selected, tab]);

  const activeModel = models.find(item => item.key === selected && canEdit(item));
  useEffect(() => { setAdjust(null); }, [activeModel?.key, mode]);
  const compact = new Set(models.filter(({key,data}) => key !== selected &&
    modelFootprint(data.model, data.size) * view.s < 22).map(item => item.key));
  const placed: PlacedModel[] = models.filter(item => !compact.has(item.key)).map(({ key, data }) => {
    const at = movingPin?.key === key ? movingPin : drag?.key === key ? drag : data;
    return {
      key,
      model: data.model ?? "",
      x: at.x * W,
      y: at.y * H,
      rotation: adjust?.key === key ? adjust.rotation : data.rotation ?? 0,
      size: adjust?.key === key ? adjust.size : data.size ?? 1,
      selected: selected === key,
      hovered: hoverModel === key || preview === key,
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
  const [showNames, setShowNames] = usePreference("noms", false);
  const [groupPins, setGroupPins] = usePreference("regrouper", true);
  const { singles, clusters } = useMemo(() => {
    const points = visible.filter(i => !i.data.kind || i.data.kind === "pin");
    if (!groupPins || mode !== "explorer" || movingPin) return { singles: points, clusters: [] };
    const keep = new Set(points.filter(i => i.key === selected || i.key === preview || revealing.has(i.key) || i.data.link ||
      favPins.includes(`${map.key}/${i.id}`)).map(i => i.key));
    const result = clusterPins(points.filter(i => !keep.has(i.key)), W * view.s, H * view.s);
    return { singles: [...result.singles, ...points.filter(i => keep.has(i.key))], clusters: result.clusters };
  }, [visible, groupPins, mode, movingPin, selected, preview, revealing, favPins, map.key, W, H, view.s]);
  /** Les PNJ serrés se regroupent comme les points ; les personnages des joueurs restent toujours visibles. */
  const { pawns, crowds } = useMemo(() => {
    const kept = here.filter((p) => !p.data.npc || `pion:${p.id}` === selected || revealing.has(`pion:${p.id}`));
    const npcs = hiddenLayers.has("pnj") ? [] : here.filter((p) => !kept.includes(p)).map((p) => ({ ...p, key: `pion:${p.id}` }));
    if (!groupPins || mode !== "explorer" || movingPin || drag) return { pawns: [...npcs, ...kept], crowds: [] };
    const result = clusterPins(npcs, W * view.s, H * view.s, 40, 2);
    return { pawns: [...result.singles, ...kept], crowds: result.clusters };
  }, [here, selected, revealing, hiddenLayers, groupPins, mode, movingPin, drag, W, H, view.s]);
  // Mesurer le texte sans la transformation de la carte, même pendant le zoom.
  const nameLayout = JSON.stringify([W, H, selected, showNames, drag, movingPin,
    singles.map(({ key, data }) => [key, data.x, data.y, data.name]),
    pawns.map(({ id, data }) => [id, data.x, data.y, data.name])]);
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
  const nearby = selectedItem && (!selectedItem.data.kind || selectedItem.data.kind === "pin")
    ? nearbyPoints(pins, selectedItem, W * view.s, H * view.s, Math.max(44, 30 * pinK * view.s))
    : [];
  const nearbyChoices = nearby.length > 0 && (
    <div className="pm-nearby" role="group" aria-label="Points proches">
      <span>À proximité</span>
      {nearby.map(({ key, data }) => (
        <button type="button" key={key} onClick={() => {
          setSelected(key);
          requestAnimationFrame(() => document.querySelector<HTMLElement>(".pm-quick-open, #pm-point-back")?.focus({ preventScroll: true }));
        }} title={data.name}
          style={{ ["--pin" as string]: data.color ?? PIN_COLORS[0] }}>
          <PinGlyph icon={pinIcon(data.icon)} size={16} /><span>{data.name}</span>
        </button>
      ))}
    </div>
  );
  const quickSelection = !bookOpen && mode === "explorer" && !toolsOpen && !movingPin && !drag
    ? selectedItem?.data ?? selectedPion?.data : null;
  const previewAbove = quickSelection && view.y + quickSelection.y * H * view.s > box.h * 0.62;
  const hiddenCount = hiddenLayers.size + hiddenIcons.size + Number(!!plane);
  const panelTabs: { id: PanelTab; label: string; count?: number }[] = [
    { id: "lieu", label: "Lieu" },
    { id: "points", label: "Repères", count: pointCount },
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
  const activeTool = tools.find(t => t.mode === mode);
  const floors=maps.filter(m=>m.floor && m.parent===(map.floor?map.parent:map.key))
    .sort((a,b)=>a.floor!.localeCompare(b.floor!,"fr",{numeric:true}));
  const mapScale = description?.scale ?? map.scale;
  const trip = describeRoute(routeLength(route), mapScale);
  const fogOn = !!fog?.enabled || (!isMj && fog === undefined);
  /** MJ : ce que le brouillard cache encore aux joueurs. */
  const fogged = (p: { x: number; y: number }) => isMj && fogOn && !isRevealed(fog, p.x * W, p.y * H);
  const transform = `translate(${view.x}px, ${view.y}px) scale(${view.s})`;
  const fogPath = (pts: { x: number; y: number }[]) => (pts.length === 1 ? `M${pts[0].x} ${pts[0].y}l0.1 0` : strokePath(pts));

  const actions: MapAction[] = [];
  const add = (label:string, icon:UiGlyph, run:()=>void, danger=false) => actions.push({label,icon,run,danger});
  let contextTitle = map.name;
  if (menu.target) {
    const item = visible.find(i => i.key === menu.target?.key);
    const pawn = here.find(p => "pion:"+p.id === menu.target?.key);
    if (item) {
      const {data,key,id,scope} = item;
      const {x,y} = data;
      contextTitle = data.name;
      const open = () => { setSelected(key); setBookOpen(true); };
      add("Ouvrir la fiche","carnet",open);
      if (linkLabel(data)) add("Traverser","portail",()=>follow(data));
      if (canEdit(item)) {
        add("Déplacer","deplacer",()=>{setSelected(key);setMoveDraft({key,x,y,fromX:x,fromY:y});});
        add("Modifier","editer",()=>setEditing({item,pin:data}));
        add("Dupliquer","plus",()=>{
          const copy = {...data,name:data.name+" · copie",createdBy:user.email};
          delete copy.revealedAt;
          delete copy.link;
          delete copy.sealed;
          const dx = 40/(view.s*W);
          copy.x = Math.max(0,Math.min(1,x+(x+dx>1?-dx:dx)));
          setSelected(savePin(null,copy,scope==="private"));
        });
        if (!data.kind || data.kind==="pin") add(data.visited?"Marquer à découvrir":"Marquer comme visité","oeil",()=>updateItem(item,{visited:!data.visited}));
        if(isMj && scope==="shared") add(data.hidden?"Révéler":"Masquer aux joueurs","masque",()=>updateItem(item,data.hidden?{hidden:false,revealedAt:Date.now()}:{hidden:true}));
      }
      if(scope==="shared") add(favPins.includes(map.key+"/"+id)?"Retirer des favoris":"Ajouter aux favoris","favori",()=>toggleFav("pins",map.key+"/"+id));
      if (owns(item)) add(data.locked?"Déverrouiller":"Verrouiller","prive",()=>updateItem(item,{locked:!data.locked}));
      if (canEdit(item)) add("Supprimer…","corbeille",()=>{open();requestAnimationFrame(()=>document.getElementById("pm-remove-start")?.click());},true);
    } else if (pawn) {
      const {id,data} = pawn;
      contextTitle = data.name;
      add("Ouvrir la fiche","carnet",()=>{setSelected("pion:"+id);setBookOpen(true);});
      add("Centrer","recentrer",()=>focusPion(id));
      if(canMovePion(id)) add("Déplacer","deplacer",()=>{
        const key="pion:"+id;
        const {x,y}=data;
        setSelected(key);
        setMoveDraft({key,x,y,fromX:x,fromY:y});
      });
      if(isMj && data.npc) add(data.hidden?"Révéler":"Masquer aux joueurs","masque",()=>updatePion(id,data,{hidden:!data.hidden}));
      if(canMovePion(id)) add("Retirer de la carte","corbeille",()=>removePion(id),true);
    } else if (!menu.target.key && viewport.current) {
      const p = toImage(menu.target.x,menu.target.y);
      if (p.x>=0 && p.y>=0 && p.x<=W && p.y<=H) {
        const at = clampRel(p);
        const point:Pin = {...at,name:"",icon:"lieu",color:PIN_COLORS[0],tags:[],notes:""};
        add("Créer un point","point",()=>setEditing({item:null,pin:point}));
        add("Note privée ici","prive",()=>setEditing({item:null,pin:point,privateNote:true}));
        add("Écrire ici","texte",()=>setEditing({item:null,pin:{...at,name:"",kind:"label",color:PIN_COLORS[7],size:1.6}}));
        if(!isMj) add("Placer mon pion","pion",()=>placePion(at,"mine"));
        else if(pionChoice!=="npc") add("Placer le pion choisi","pion",()=>placePion(at));
        add("Poser un nouveau PNJ","pion",()=>placePion(at,"npc"));
        add("Poser un modèle 3D","modele",()=>{setAnchor(at);setMode("modele");setPaletteOpen(true);});
        add("Mesurer depuis ici","mesure",()=>{setSelected(null);setMode("mesure");setRoute([p]);});
        if(isMj && live.enabled) add("Signaler ici","recentrer",()=>live.signal(at));
        if(isMj) add("Montrer à la table","montrer",()=>showToTable(at,view.s/fit.current));
      }
      if(here.some(i=>i.id===user.uid))add("Retrouver mon pion","pion",()=>focusPion(user.uid));
      add("Gestes et raccourcis","explorer",()=>setHelp(true));
    }
  }
  useEffect(() => {
    if (immersive && mode !== "explorer") setImmersive(false);
  }, [immersive, mode]);

  const canProject=isMj && publicMap(map,maps,access,unlocked?.list) && fog!==undefined && imageState==="ready";
  const toggleProjection=()=>{
    if(projector){setProjector(null);return;}
    if(!canProject) return;
    const screen=window.open("about:blank","_blank","popup,width=1200,height=800");
    if(!screen){setError("Autorise les fenêtres de projection pour ce site.");return;}
    screen.opener=null;
    screen.document.title="Atlas · Projection";
    screen.document.body.style.cssText="margin:0;background:#0b0d22;overflow:hidden";
    const canvas=screen.document.createElement("canvas");
    canvas.style.cssText="display:block;width:100vw;height:100vh";
    screen.document.body.append(canvas);
    setProjector(screen);
    setMenuOpen(null);
    setToolsOpen(false);
  };
  useLayoutEffect(()=>{
    if(!projector) return;
    const close=()=>setProjector(null);
    const stop=()=>projector.close();
    window.addEventListener("pagehide",stop);
    projector.addEventListener("pagehide",close);
    return ()=>{
      window.removeEventListener("pagehide",stop);
      if(!projector.closed) {
        projector.removeEventListener("pagehide",close);
        stop();
      }
    };
  },[projector]);
  useLayoutEffect(()=>{
    if(!projector || projector.closed) return;
    if(!canProject){setProjector(null);return;}
    const canvas=projector.document.querySelector("canvas");
    if(!canvas) return;
    const draw=()=>{
      const dpr=Math.min(2,projector.devicePixelRatio);
      const w=Math.round(projector.innerWidth*dpr),h=Math.round(projector.innerHeight*dpr);
      if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
      const pins=visible.filter(i=>i.scope==="shared").map(i=>i.data);
      paintProjection(canvas,background.current,view,box,fog,publicMarkers(map,fog,pins,here.map(i=>i.data)));
    };
    draw();
    projector.addEventListener("resize",draw);
    return ()=>projector.removeEventListener("resize",draw);
  },[projector,canProject,view,box,fog,map,visible,here]);

  // ---------------------------------------------------------------- rendu
  return (
    <div style={{["--panel-size" as string]:panelSize+"px"}} data-mode={mode} data-sheet={toolsOpen || movingPin ? 0 : sheet} className={`place-map${immersive ? " is-immersive" : ""}${toolsOpen ? " tools-open" : ""}${bookOpen ? "" : " map-only"}${quickSelection ? " has-quick" : ""}`}>
      <div className="pm-stage">
        {menu.target && actions.length > 0 && <ContextActions target={menu.target} title={contextTitle} actions={actions} close={menu.close}/>}
        {(projector || live.frame || live.casting || live.error) && <div className="pm-live">
          {projector && <button className="pm-chip" type="button" onClick={toggleProjection}>Arrêter la projection</button>}
          {live.error && <span role="alert">{live.error}</span>}
          {live.casting && <button className="pm-chip" type="button" onClick={()=>live.setCasting(false)}>Arrêter le partage</button>}
          {live.frame && <button className="pm-chip" type="button" aria-pressed={live.following} onClick={()=>live.setFollowing(!live.following)}>{live.following?"Reprendre la main":"Suivre le MJ"}</button>}
        </div>}
        {newNpc && <NewNpcForm isMj={isMj} onCancel={() => setNewNpc(null)} onCreate={(name, shown) => placeNewNpc(newNpc, name, shown)} />}
        {finder && <MapFinder storageKey={recentKey+"-views-"+map.key} snapshot={snapshot}
          entries={[...visible.map(i=>({...i,favorite:i.scope==="shared" && favPins.includes(map.key+"/"+i.id)})),
            ...here.map(i=>({key:"pion:"+i.id,data:i.data,pawn:true,favorite:false}))]}
          close={()=>setFinder(false)} choose={key=>{setFinder(false);if(key.startsWith("pion:"))focusPion(key.slice(5));else focusItem(key);}}
          restore={entry=>{setFinder(false);recordView();setSelected(null);touched.current=true;setView(restoreStop(entry,box.w,box.h,fit.current),FLIGHT);}}/>}
        {help && <Dialog title="Gestes et raccourcis" onCancel={() => setHelp(false)} onSubmit={() => setHelp(false)} actions={<button className="btn" type="submit">Fermer</button>}>
          <p>Clic droit ou appui long pour les actions sur place. Double-clic pour zoomer.</p>
          <div className="pm-keys">{[...tools,{label:"Immersion",key:"I"},{label:"Rechercher",key:"/"},{label:"Annuler",key:"Ctrl Z"},{label:"Rétablir",key:"Ctrl Y"},{label:"Quitter l’outil",key:"Échap"}].map(t => <div key={t.key}>{t.label}<kbd>{t.key}</kbd></div>)}</div>
        </Dialog>}
        {imageState !== "ready" && <div className="pm-loading" role="status">
          {imageState === "failed" ? "Image de la carte indisponible" : "Ouverture de la carte…"}
        </div>}
        <div ref={viewport} tabIndex={0} aria-label="Carte interactive" {...menu.events} onDoubleClick={e => {
          if (mode !== "explorer" || movingPin || (e.target as Element).closest(".pm-item")) return;
          const r = e.currentTarget.getBoundingClientRect();
          recordView();
          zoomAt(1.7, e.clientX-r.left, e.clientY-r.top);
        }} className={`pm-viewport is-${mode}${movingPin ? " is-positioning" : ""}`} onPointerDown={e => { setMenuOpen(null); onPointerDown(e); }} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
          onPointerLeave={() => { live.pointer.current=null; cancelAnimationFrame(cursorFrame.current); setCursor(null); }}
          onPointerCancel={e => { setFrame(null); pointers.current.delete(e.pointerId); gesture.current = null; setStroke(null); setCursor(null); }}>
          <div className="pm-world" style={{ width: W, height: H, transform }}>
            <img ref={background} style={{viewTransitionName: mapTransition(map.key)}} onLoad={() => setImageState("ready")} onError={() => setImageState("failed")} src={mapImage(map)} width={W} height={H} alt={`Carte de ${map.name}`} draggable={false} />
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
                <ModelLayer plane={plane} models={placed} view={view} width={box.w} height={box.h} mapHeight={H} />
              </Suspense>
            </ModelBoundary>
          )}

          <div className="pm-world pm-world-over" inert={!!movingPin} style={{ width: W, height: H, transform }}>
            {plane && plane !== "Physique" && <div className="pm-light" data-plane={plane} aria-hidden="true" />}
            {!flatModels && placed.filter(m => !m.preview && LIVING_MODELS[m.model]).slice(0, 40).map(m => {
              const life = LIVING_MODELS[m.model], foot = modelFootprint(m.model, m.size);
              // la hauteur remonte à l'écran comme dans ModelLayer
              return <span key={`vie-${m.key}`} aria-hidden="true" className={`pm-life${m.hidden ? " is-hidden" : ""}`}
                style={{ left: m.x, top: m.y - foot * life.at * MODEL_TILT, width: foot * life.size, ["--life" as string]: life.color, ["--beat" as string]: `${-(m.x + m.y) % 7}s` }}>
                {life.smoke && <><i /><i /><i /></>}
              </span>;
            })}
            {route.length>0 && <svg className="pm-route" aria-hidden="true">
              <polyline points={route.map(p=>p.x+","+p.y).join(" ")} fill="none" stroke="#432d4b" strokeWidth={5/view.s}/>
              <polyline points={route.map(p=>p.x+","+p.y).join(" ")} fill="none" stroke="#ffdf91" strokeDasharray={8/view.s} strokeWidth={3/view.s}/>
              {route.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r={5/view.s} fill="#ffdf91" stroke="#432d4b" strokeWidth={2/view.s}/>)}
            </svg>}
            {pins.filter(i=>i.data.glow).map(({key,data})=>{
              const at=movingPin?.key===key?movingPin:drag?.key===key?drag:data;
              return <span aria-hidden key={key} className="pm-lamp" style={{left:at.x*W,top:at.y*H}}/>;
            })}
            {mode === "groupe" && <>
              {frame && <div className="pm-selection-frame" style={{left:frame.x, top:frame.y, width:frame.w, height:frame.h}} />}
              {group.map(({key,data}) => <span key={key} className="pm-selection-mark" style={{
                left:data.x*W, top:data.y*H,transform: `translate(-50%,-50%) scale(${1/view.s})`
              }} />)}
            </>}
            {(fogOn || fogDraft || lifting) && (
              <svg className={`pm-fog${isMj ? " is-mj" : ""}${lifting && !fogOn ? " is-lifting" : ""}`} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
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
                        return pts.length ? <path className={`pm-fog-opening${revealing.has(`fog:${i}`) ? " is-new" : ""}`} key={i} d={fogPath(pts)} stroke={r.cover?"white":"black"} strokeWidth={r.w} /> : null;
                      })}
                      {fogDraft && <path d={fogPath(fogDraft)} stroke={coverFog?"white":"black"} strokeWidth={fogWidth} />}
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
                    <g key={id} className={`pm-zone${data.hidden ? " is-hidden" : ""}${revealing.has(`zone:${id}`) ? " is-revealing" : ""}`} style={{ ["--zone" as string]: data.color }}>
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
                  className={`pm-item pm-zone-name${revealing.has(`zone:${id}`) ? " is-revealing" : ""}${data.hidden ? " is-hidden" : ""}${isMj && data.only?.length ? " is-only" : ""}`}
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
              const at = movingPin?.key === item.key ? movingPin : drag?.key === item.key ? drag : item.data;
              const size = modelFootprint(item.data.model, item.data.size ?? 1);
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`pm-item pm-model-handle${selected === item.key ? " is-selected" : ""}${preview === item.key ? " is-preview" : ""}${revealing.has(item.key) ? " is-revealing" : ""}`}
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

            {activeModel && !movingPin && !drag && (mode === "modele" || mode === "explorer") &&
              <ModelGrips key={activeModel.key} item={activeModel} scale={view.s} width={W} height={H}
                preview={adjust} onPreview={setAdjust} onCommit={patch => updateItem(activeModel,patch)} />}
            {labels.map((item) => {
              const at = movingPin?.key === item.key ? movingPin : drag?.key === item.key ? drag : item.data;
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

            {originMark && <span className="pm-origin" aria-hidden="true"
              style={{ left: originMark.x * W, top: originMark.y * H, transform: `translate(-50%, -50%) scale(${1/view.s})` }} />}
            {[...clusters.map((c) => ({ ...c, npc: false })), ...crowds.map((c) => ({ ...c, npc: true }))].map(({ members, x, y, npc }) => (
              <button type="button" className={`pm-item pm-cluster${npc ? " is-npc" : ""}`} key={`cluster-${members[0].key}`}
                style={{ left: x * W, top: y * H, transform: `translate(-50%, -50%) scale(${1 / view.s})` }}
                aria-label={`Explorer les ${members.length} ${npc ? "PNJ" : "points"} regroupés`}
                onPointerDown={e => e.stopPropagation()}
                onClick={() => {
                  const s = Math.min(Math.max(4, fit.current * 3), view.s * 2.4);
                  const first = members[0];
                  const stillTogether = members.every(i => Math.hypot((i.data.x - first.data.x) * W * s, (i.data.y - first.data.y) * H * s) <= 44);
                  recordView();
                  touched.current = true;
                  setSelected(stillTogether ? first.key : null);
                  setView({ s, x: box.w / 2 - x * W * s, y: box.h / 2 - y * H * s }, FLIGHT);
                }}>
                {members.length}
              </button>
            ))}
            {singles.map((item) => {
              const { key, data } = item;
              const at = movingPin?.key === key ? movingPin : drag?.key === key ? drag : data;
              const cls = ["pm-item", "pm-pin", selected === key && "is-selected", data.hidden && "is-hidden", fogged(data) && item.scope === "shared" && "is-fogged", isMj && data.only?.length && "is-only", item.scope === "private" && "is-private", data.link && "is-link", data.link && data.sealed && "is-sealed", revealing.has(key) && "is-revealing"];
              return (
                <button
                  key={key}
                  type="button"
                  className={[...cls, favPins.includes(`${map.key}/${item.id}`) && "is-favorite", preview === key && "is-preview", (canPreviewDrag(item) || canDrag(item)) && "is-movable", drag?.key === key && "is-dragging"].filter(Boolean).join(" ")}
                  style={{
                    left: at.x * W,
                    top: at.y * H,
                    ["--pin" as string]: data.color ?? PIN_COLORS[0],
                    ["--inv" as string]: pinK,
                    ["--name-k" as string]: nameK,
                  }}
                  aria-label={data.name}
                  data-seal={!data.link && item.scope==="shared" ? data.icon : undefined}
                  aria-description={[PIN_ICON_LABEL[pinIcon(data.icon)],data.locked && "Verrouillé",data.visited && "Visité",fogged(data) && "Sous le brouillard"].filter(Boolean).join(" · ")}
                  {...itemHandlers(item)}
                >
                  <span className="pm-pin-mark">
                    {data.link ? <MapGlyph name={data.sealed ? "prive" : "portail"} size={18} /> : <PinGlyph icon={pinIcon(data.icon)} size={17} />}
                  </span>
                  {favPins.includes(`${map.key}/${item.id}`) && <span className="pm-star"><MapGlyph name="favori" size={11} filled /></span>}
                  {(data.locked || data.visited!==undefined) && <span aria-hidden className={data.visited?"pm-pin-state visited":"pm-pin-state"}>{data.locked?<MapGlyph name="prive" size={10}/>:data.visited?"✓":"?"}</span>}
                  <span className="pm-pin-name">{data.name}<small>{[item.scope==="private"?"Privé":PIN_ICON_LABEL[pinIcon(data.icon)],data.tags?.[0]].filter(Boolean).join(" · ")}</small></span>
                </button>
              );
            })}

            {live.frame?.pointer && <span aria-hidden className="pm-live-pointer" style={{left:live.frame.pointer.x*W,top:live.frame.pointer.y*H,transform:"translate(-50%,-50%) scale("+1/view.s+")"}}/>}
            {shownSpot && (() => {
              // hors du cadre, le repère se tient au bord, dans la direction de l'endroit montré
              const edge = (v: number, size: number) => Math.min(size - 26, Math.max(26, v));
              const left = (edge(view.x + shownSpot.x * W * view.s, box.w) - view.x) / view.s;
              const top = (edge(view.y + shownSpot.y * H * view.s, box.h) - view.y) / view.s;
              return <span key={shownSpot.at} className="pm-beacon is-shown" style={{ left, top, ["--inv" as string]: 1 / view.s }} aria-hidden="true" />;
            })()}
            {beacon && <span key={beacon.at} className="pm-beacon" style={{ left: beacon.x * W, top: beacon.y * H, ["--inv" as string]: 1 / view.s }} aria-hidden="true" />}

            {pawns.map(({ id, data }) => {
              const key = `pion:${id}`;
              const at = movingPin?.key === key ? movingPin : drag?.key === key ? drag : data;
              const cls = ["pm-item", "pm-pion", (!animatePawns || at!==data) && "is-instant", selected === key && "is-selected", data.hidden && "is-hidden", data.npc && fogged(data) && "is-fogged", data.npc && "is-npc", id === user.uid && "is-mine", canMovePion(id) && "is-movable", revealing.has(key) && "is-revealing"];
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
                  data-map-key={key} {...pionHandlers(id, data)}
                >
                  <span className="pm-pion-mark" aria-hidden="true">
                    {portraitFor(id,data)}
                  </span>
                  <span className="pm-pin-name">{data.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {overviewSize>0 && view.s > fit.current * 1.45 && !fogOn && mode === "explorer" && !movingPin && (
          <button type="button" className="pm-overview" style={{width:"min("+overviewSize+"px, 34%)"}} aria-label="Se repérer sur la carte" title="Clique ou déplace le cadre pour naviguer"
            onPointerDown={e => {
              if (!e.isPrimary || e.button !== 0) return;
              stop();
              const { x, y } = overviewPoint(e);
              const inside = e.target instanceof HTMLSpanElement;
              overviewGrip.current = { id: e.pointerId,
                dx: inside ? (box.w / 2 - view.x) / (W * view.s) - x : 0,
                dy: inside ? (box.h / 2 - view.y) / (H * view.s) - y : 0,
              };
              e.currentTarget.setPointerCapture(e.pointerId);
              if (!inside) navigateOverview(x, y);
            }}
            onPointerMove={e => {
              const grip = overviewGrip.current;
              if (!grip || grip.id !== e.pointerId) return;
              const { x, y } = overviewPoint(e);
              navigateOverview(x + grip.dx, y + grip.dy);
            }}
            onLostPointerCapture={() => { overviewGrip.current = null; }}
            onKeyDown={e => {
              if (!e.key.startsWith("Arrow")) return;
              e.preventDefault();
              const dx = Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
              const dy = Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp");
              navigateOverview((box.w / 2 - view.x + dx * box.w / 5) / (W * view.s),
                (box.h / 2 - view.y + dy * box.h / 5) / (H * view.s));
            }}
            onClick={e => { if (!e.detail) resetFraming(); }}>
            <img src={mapImage(map)} alt="" draggable={false}/>
            <span style={{ left:`${-100*view.x/(W*view.s)}%`,top:`${-100*view.y/(H*view.s)}%`,
              width:`${100*box.w/(W*view.s)}%`,height:`${100*box.h/(H*view.s)}%` }}/>
          </button>
        )}

        {/* ---------------------------------------------------------------- barre d'outils */}
        {quickSelection && <section className={`pm-quick${previewAbove ? " is-above" : ""}`} aria-label="Sélection sur la carte"
          style={{ ["--pin" as string]: quickSelection.color ?? PIN_COLORS[0] }}>
          <div className="pm-quick-main">
            <button type="button" className="pm-quick-open" aria-label={`Ouvrir la fiche de ${quickSelection.name}`}
              onClick={() => {
                setBookOpen(true);
                requestAnimationFrame(() => document.querySelector<HTMLElement>("#pm-book .pm-detail .pm-link")?.focus());
              }}>
              <span className="pm-list-mark">
                {selectedPion ? <MapGlyph name="pion" /> : selectedItem?.data.kind === "model" ? <MapGlyph name="modele" />
                  : selectedItem?.data.kind === "label" ? <MapGlyph name="texte" />
                  : <PinGlyph icon={pinIcon(selectedItem?.data.icon)} size={18} />}
              </span>
              <span className="pm-quick-copy">
                <strong>{quickSelection.name}</strong>
                <span>{selectedItem?.data.notes?.trim() || selectedItem?.data.tags?.join(" · ") || "Ouvrir la fiche"}</span>
              </span>
              <MapGlyph name="carnet" size={16} />
            </button>
            <button type="button" className="pm-tool" aria-label="Centrer sur la sélection" title="Centrer sur la sélection"
              onClick={() => selectedItem ? focusItem(selectedItem.key) : selectedPion && focusPion(selectedPion.id)}>
              <MapGlyph name="recentrer" />
            </button>
            <button type="button" className="pm-tool" aria-label="Fermer l’aperçu" onClick={() => setSelected(null)}>
              <MapGlyph name="fermer" />
            </button>
          </div>
          {nearbyChoices}
        </section>}
        {movingPin && moveTarget && (
          <div className="pm-move-bar" ref={moveBar} role="group" tabIndex={-1} aria-label={`Déplacer ${moveTarget.data.name}`}>
            <div>
              <strong>{moveTarget.data.name}</strong>
              <span role="status">{changed ? "Position à confirmer" : "Choisis une position sur la carte"}</span>
            </div>
            <button type="button" className="btn btn-small" onClick={() => finishMove(false)}>Annuler</button>
            <button type="button" className="btn btn-small" disabled={!changed} onClick={() => finishMove(true)}>Valider</button>
          </div>
        )}
        {!movingPin && <div className="pm-map-controls pm-menu-host">
          <div className="pm-bar">
            <button type="button" className="pm-bar-button pm-find-toggle" aria-keyshortcuts="/" title="Rechercher sur la carte (/)" onClick={openPointSearch}>
              <MapGlyph name="chercher" /><span>Rechercher</span>
            </button>
            {isMj && <button id="pm-menu-table" type="button" className={`pm-bar-button${live.casting || projector ? " is-live" : ""}`}
              aria-expanded={menuOpen === "table"} aria-controls="pm-table-menu" onClick={() => setMenuOpen(menuOpen === "table" ? null : "table")}>
              <MapGlyph name="montrer" /><span>Table</span>
            </button>}
            <button id="pm-menu-affichage" type="button" className="pm-bar-button" aria-expanded={menuOpen === "affichage"} aria-controls="pm-display-menu"
              onClick={() => setMenuOpen(menuOpen === "affichage" ? null : "affichage")}>
              <MapGlyph name="calques" /><span>Affichage</span>
            </button>
            <button type="button" className="pm-bar-button pm-book" aria-controls="pm-book" aria-expanded={bookOpen}
              title={bookOpen ? "Masquer le carnet" : "Ouvrir le carnet"} onClick={() => setBookOpen(!bookOpen)}>
              <MapGlyph name="carnet" /><span>Carnet</span>
            </button>
          </div>
          {isMj && menuOpen === "table" && <div id="pm-table-menu" className="pm-menu" role="group" aria-label="Montrer à la table">
            <ShowViewButton onShow={showView} />
            {live.enabled && <button type="button" aria-pressed={live.casting} onClick={() => { live.setCasting(!live.casting); setMenuOpen(null); }}>
              <MapGlyph name="deplacer"/><span>{live.casting ? "Arrêter le partage" : "Partager ma vue en direct"}<small>Les joueurs suivent ton cadrage et ton pointeur</small></span></button>}
            <button type="button" onClick={() => { toggleProjection(); setMenuOpen(null); }} disabled={!canProject}>
              <MapGlyph name="projeter"/><span>{projector ? "Arrêter la projection" : "Projeter sur un écran"}<small>{canProject ? "Fenêtre séparée, sans les secrets" : "Lieu réservé ou en cours de chargement"}</small></span></button>
          </div>}
          {menuOpen === "affichage" && <div id="pm-display-menu" className="pm-menu" role="group" aria-label="Affichage">
            <label className="pm-switch"><input type="checkbox" checked={showNames} onChange={e => setShowNames(e.target.checked)}/>Noms des points</label>
            <label className="pm-switch"><input type="checkbox" checked={groupPins} onChange={e => setGroupPins(e.target.checked)}/>Regrouper les points serrés</label>
            <label className="pm-switch"><input type="checkbox" checked={overviewSize > 0} onChange={e => setOverviewSize(e.target.checked ? 154 : 0)}/>Mini-carte en zoomant</label>
            <label className="pm-switch"><input type="checkbox" checked={animatePawns} onChange={e => setAnimatePawns(e.target.checked)}/>Animer les pions</label>
            <button type="button" aria-keyshortcuts="I" disabled={mode !== "explorer"} onClick={toggleImmersion}>
              <MapGlyph name="oeil"/><span>Carte seule</span><kbd>I</kbd></button>
            <button type="button" onClick={() => {
              setMenuOpen(null);
              recordView();
              touched.current=true;
              const s=1/window.devicePixelRatio;
              const v=cameraTarget.current;
              const pixel=(n:number)=>Math.round(n/s)*s;
              setView({s,x:pixel(box.w/2-(box.w/2-v.x)*s/v.s),y:pixel(box.h/2-(box.h/2-v.y)*s/v.s)},FLIGHT);
            }}><MapGlyph name="carte"/><span>Taille réelle de l’image</span></button>
            <button type="button" onClick={() => { setMenuOpen(null); setHelp(true); }}><MapGlyph name="explorer"/><span>Gestes et raccourcis</span><kbd>?</kbd></button>
          </div>}
        </div>}
        {immersive && <button type="button" className="btn pm-exit" onClick={toggleImmersion}><MapGlyph name="fermer" size={16}/> Quitter la carte seule</button>}
        {!movingPin && <div className="pm-zoom" role="group" aria-label="Cadrage">
          {(past.length > 0 || future.length > 0) && mode === "explorer" && <span className="pm-history">
            <button type="button" className="pm-tool" disabled={!past.length} aria-label="Vue précédente" title="Vue précédente" onClick={() => revisit(false)}><MapGlyph name="retour" /></button>
            <button type="button" className="pm-tool is-mirrored" disabled={!future.length} aria-label="Vue suivante" title="Vue suivante" onClick={() => revisit(true)}><MapGlyph name="retour" /></button>
          </span>}
          <button type="button" className="pm-tool" aria-label="Dézoomer" onClick={() => zoomCenter(1 / 1.4)}><MapGlyph name="moins" /></button>
          <button type="button" className="pm-fit" aria-label="Voir toute la carte" title="Voir toute la carte" onClick={resetFraming}>{Math.round(view.s / fit.current * 100)} %</button>
          <button type="button" className="pm-tool" aria-label="Zoomer" onClick={() => zoomCenter(1.4)}><MapGlyph name="plus" /></button>
        </div>}
        <div className="pm-hud" hidden={!!movingPin}>
          <div className="pm-mobile-tools">
            <button type="button" className={`btn${mode === "explorer" ? "" : " is-active"}`} aria-expanded={toolsOpen} aria-controls="map-tools"
              onClick={() => { setToolsOpen(open => !open); setSheet(0); }}>
              <MapGlyph name={toolsOpen ? "fermer" : mode === "explorer" ? "editer" : activeTool!.glyph} size={18}/>
              {toolsOpen ? "Fermer" : mode === "explorer" ? "Outils" : activeTool!.short}
            </button>
            {mode !== "explorer" && !toolsOpen && <button type="button" className="btn btn-primary" onClick={() => { setMode("explorer"); setZoneDraft([]); }}>Terminer</button>}
            {undo.length > 0 && !toolsOpen && <button type="button" className="btn pm-undo" aria-label="Annuler" onClick={undoLast}><MapGlyph name="annuler" /></button>}
          </div>
          <nav id="map-tools" className="pm-rail" aria-label="Outils de la carte"
            onPointerOver={e => positionToolTip(e.target)} onFocus={e => positionToolTip(e.target)}
            onScroll={e => positionToolTip(e.currentTarget.querySelector("button:hover, button:focus-visible"))}>
            {TOOL_GROUPS.filter(g => isMj || !g.tools[0].mj).map(g => <div key={g.name} className={`pm-rail-group${g.tools[0].mj ? " is-mj" : ""}`} role="group" aria-label={g.name}>
              <span className="pm-rail-title" aria-hidden="true">{g.name}</span>
              {g.tools.map(t => (
                <button
                  key={t.mode}
                  type="button"
                  className="pm-tool"
                  aria-pressed={mode === t.mode}
                  aria-label={t.label}
                  aria-keyshortcuts={t.key}
                  data-tip={t.label}
                  data-key={t.key}
                  onClick={() => {
                    setPaletteOpen(t.mode !== "modele" || mode !== "modele" || !paletteOpen);
                    setMode(t.mode);
                    if (t.mode === "mesure") setSelected(null);
                    setToolsOpen(false);
                    setZoneDraft([]);
                  }}
                >
                  <MapGlyph name={t.glyph} /><span className="pm-tool-caption" aria-hidden="true">{t.short}</span>
                </button>
              ))}
            </div>)}
            <div className="pm-rail-group pm-rail-history">
              <button type="button" className="pm-tool" aria-label="Annuler" aria-keyshortcuts="Control+Z" data-tip="Annuler" data-key="Ctrl Z" disabled={!undo.length} onClick={undoLast}>
                <MapGlyph name="annuler" />
              </button>
              {redo.length > 0 && <button type="button" className="pm-tool" aria-label="Rétablir" data-tip="Rétablir" onClick={redoLast}><span style={{transform:"scaleX(-1)"}}><MapGlyph name="annuler"/></span></button>}
            </div>
          </nav>

          {mode==="mesure" && <div className="pm-flyout pm-selection">
            <div role="status" className="pm-measure">
              {route.length<2 ? <span>{route.length?"Touche l’étape suivante":"Touche la carte pour marquer le départ"}</span>
                : <><strong>{trip.distance}</strong><span>{trip.walk ?? "Cette carte n’a pas encore d’échelle."}</span></>}
            </div>
            {isMj && route.length>1 && (calibrating ? <form className="pm-calibrate" onSubmit={e=>{
              e.preventDefault();
              const metres=Number(realLength);
              if(!(metres>0))return;
              fail(backend.setDoc(paths.description(map.key),{scale:metres/routeLength(route)},{merge:true}),"L’échelle n’a pas pu être enregistrée.");
              setCalibrating(false);setRealLength("");
            }}>
              <label className="field"><span className="field-label">Longueur réelle de ce tracé, en mètres</span>
                <input autoFocus type="number" inputMode="decimal" min="0" step="any" required placeholder="500" value={realLength} onChange={e=>setRealLength(e.target.value)}/></label>
              <div className="pm-flyout-row">
                <button type="submit" className="btn btn-small btn-primary">Enregistrer l’échelle</button>
                <button type="button" className="btn btn-small" onClick={()=>setCalibrating(false)}>Annuler</button>
              </div>
            </form> : <button type="button" className="pm-link" onClick={()=>setCalibrating(true)}>{mapScale?"Corriger l’échelle":"Définir l’échelle avec ce tracé"}</button>)}
            <div className="pm-flyout-row">
              <button type="button" className="btn btn-small" disabled={!route.length} onClick={()=>setRoute(r=>r.slice(0,-1))}>Retirer le dernier</button>
              <button type="button" className="btn btn-small" onClick={()=>setMode("explorer")}>Terminer</button>
            </div>
          </div>}
          {mode === "groupe" && isMj && <div className="pm-flyout pm-selection">
            <span role="status">{relocating ? "Choisis le nouveau centre sur la carte" : group.length ? `Sélection · ${group.length}` : "Encadre les éléments partagés"}</span>
            {group.length > 0 && <div className="pm-flyout-row">
              <button type="button" className="btn btn-small" disabled={groupPending} onClick={() => setRelocating(!relocating)}>{relocating ? "Annuler" : "Déplacer"}</button>
              {!relocating && group.length>1 && <>
                <button type="button" className="btn btn-small" disabled={groupPending} onClick={()=>void transformGroup(undefined,"y")}>En ligne</button>
                <button type="button" className="btn btn-small" disabled={groupPending} onClick={()=>void transformGroup(undefined,"x")}>En colonne</button>
              </>}
              {!relocating && <button type="button" className="btn btn-small" disabled={groupPending} onClick={()=>{
                const offset=40/(view.s*W);
                const max=Math.max(...group.map(i=>i.data.x));
                const min=Math.min(...group.map(i=>i.data.x));
                const dx=1-max>=min?Math.min(offset,1-max):-Math.min(offset,min);
                const ids=group.map(()=>newId());
                commit(group.map(({data},i)=>{
                  const copy={...data,x:data.x+dx,name:data.name+" · copie",createdBy:user.email,updatedBy:user.email,updatedAt:Date.now()};
                  delete copy.link;delete copy.sealed;delete copy.revealedAt;
                  return {path:paths.pin(map.key,ids[i]),prev:null,next:copy};
                }),"La duplication du groupe a échoué.");
                setSelection(ids.map(id=>"s:"+id));
              }}>Dupliquer</button>}
              {!relocating && group.some(i=>i.data.hidden) && <button type="button" className="btn btn-small btn-primary" disabled={groupPending} onClick={() => void transformGroup(undefined,undefined,false)}>Révéler aux joueurs</button>}
              {!relocating && group.some(i=>!i.data.hidden) && <button type="button" className="btn btn-small" disabled={groupPending} onClick={() => void transformGroup()}>Cacher aux joueurs</button>}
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
          {mode === "pion" && (
            <div className="pm-flyout" role="group" aria-label="Pion à poser">
              <div className="pm-flyout-row pm-pion-choices">
                {!isMj && <button type="button" className="pm-chip" aria-pressed={pionChoice === "mine"} onClick={() => setPionChoice("mine")}>
                  Mon pion
                </button>}
                <button type="button" className="pm-chip" aria-pressed={pionChoice === "npc"} onClick={() => setPionChoice("npc")}>
                  Nouveau PNJ
                </button>
                {(characters ?? []).map((c) => (
                  <button key={c.id} type="button" className="pm-chip" aria-pressed={pionChoice === c.id} onClick={() => setPionChoice(c.id)}>
                    {characterName(c.data)}
                  </button>
                ))}
              </div>
              {npcChoices.length > 0 && <NpcPicker fiches={npcChoices} value={pionChoice.replace(/^fiche:/, "")} onChoose={(id) => setPionChoice(`fiche:${id}`)} />}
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
              {!fogOn ? <>
                <p className="pm-hint">Les joueurs voient toute la carte. Une fois couverte, tu peins les zones à dévoiler.</p>
                <button type="button" className="btn btn-small btn-primary" onClick={()=>setFogEnabled(true)}>
                  {fog?.reveals?.length ? "Reprendre le brouillard" : "Couvrir la carte"}
                </button>
              </> : <>
              <div className="pm-chips" role="group" aria-label="Effet du pinceau">
                <button type="button" className="pm-chip" aria-pressed={!coverFog} onClick={()=>setCoverFog(false)}>Révéler</button>
                <button type="button" className="pm-chip" aria-pressed={coverFog} onClick={()=>setCoverFog(true)}>Recouvrir</button>
              </div>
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
              <button type="button" className="btn btn-small" onClick={()=>setFogEnabled(false)}>Lever le brouillard</button>
              </>}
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
                        if (anchor) {
                          setSelected(savePin(null,{kind:"model",name:x.label,...anchor,model:x.id,rotation:0,size:1},false));
                          setAnchor(null);
                          setMode("explorer");
                          return;
                        }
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
      {bookOpen && <div className="pm-binding" inert={!!movingPin}>
        <button type="button" className="pm-width-grip" aria-label="Redimensionner le carnet avec les flèches"
          onKeyDown={e => {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
            e.preventDefault();
            setPanelSize(Math.min(520, Math.max(300, panelSize + (e.key === "ArrowLeft" ? 12 : -12))));
          }}
          onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={e => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            const right = e.currentTarget.parentElement!.parentElement!.getBoundingClientRect().right;
            setPanelSize(Math.max(300, Math.min(520, Math.round(right - e.clientX))));
          }} />
        <div className="pm-sheet-bar">
          <button type="button" aria-controls="pm-book" aria-expanded={sheet !== 0}
            onPointerDown={e => { gripStart.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerCancel={() => { gripStart.current = null; }}
            onPointerUp={e => {
              const delta = (gripStart.current ?? e.clientY) - e.clientY;
              if (Math.abs(delta) > 20) {
                gripStart.current = null;
                setSheet(delta > 0 ? (sheet === 0 ? 1 : 2) : (sheet === 2 ? 1 : 0));
              }
            }}
            onClick={e => { if (!e.detail || gripStart.current !== null) setSheet(sheet === 0 ? 1 : 0); }}>
            <MapGlyph name="carnet" size={18}/><span>{selectedItem?.data.name ?? selectedPion?.data.name ?? map.name}</span>
          </button>
          <button type="button" aria-label={sheet === 2 ? "Réduire le carnet" : "Déployer le carnet"} onClick={() => setSheet(sheet === 2 ? 1 : 2)}>
            <MapGlyph name={sheet === 2 ? "moins" : "plus"}/>
          </button>
        </div>
      </div>}
      <aside ref={book} id="pm-book" className={`pm-panel${selectedItem || selectedPion ? " has-detail" : ""}`} hidden={!bookOpen} inert={!!movingPin} aria-label={`Carnet · ${map.name}`}
        onClickCapture={e=>{
          if(!selectedItem || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey ||
            !(e.target as Element).closest("a[href*='#/chronique/']")) return;
          chronicleOrigin={entry:location.key,user:user.uid,map:map.key,point:selectedItem.key,sheet};
        }}>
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
          {floors.length>0 && <nav aria-label="Étages" className="pm-chips">
            {map.floor && map.parent && maps.some(m=>m.key===map.parent) &&
              <Link className="pm-chip" viewTransition to={"/lieux/"+map.parent}>Vue générale</Link>}
            {floors.map(m=><Link className="pm-chip" key={m.key} viewTransition to={"/lieux/"+m.key} aria-current={m.key===map.key?"page":undefined}>{m.floor}</Link>)}
          </nav>}
          {map.subtitle && <p className="pm-subtitle">{map.subtitle}</p>}
        </header>

        {selectedPion ? (
          <PionDetail
            key={selectedPion.id}
            pion={selectedPion.data}
            fiche={ficheOf(selectedPion.data)}
            fiches={npcChoices}
            onCreateEntry={() => fail(createEntry(selectedPion.data.name).then((fiche) => updatePion(selectedPion.id, selectedPion.data, { fiche })), "L'entrée n'a pas pu être créée.")}
            portrait={portraitFor(selectedPion.id,selectedPion.data)}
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
            placeName={map.name}
            nearbyChoices={nearbyChoices}
            isMj={isMj}
            fav={favPins.includes(`${map.key}/${selectedItem.id}`)}
            canEdit={canEdit(selectedItem)}
            audience={isMj ? audienceOf(selectedItem.data.only) : null}
            linkLabel={linkLabel(selectedItem.data)}
            onFollow={() => follow(selectedItem.data)}
            onFav={() => toggleFav("pins", `${map.key}/${selectedItem.id}`)}
            onBack={() => setSelected(null)}
            onEdit={() => setEditing({ item: selectedItem, pin: selectedItem.data })}
            onMove={!selectedItem.data.kind || selectedItem.data.kind === "pin" ? () => {
              const { x, y } = selectedItem.data;
              setZoneDraft([]);
              setMode("explorer");
              setToolsOpen(false);
              setMoveDraft({ key: selectedItem.key, fromX: x, fromY: y, x, y });
              viewport.current?.scrollIntoView({ block: "nearest" });
            } : undefined}
            onPatch={(patch) => updateItem(selectedItem, patch)}
            onDelete={() => deleteItem(selectedItem)}
            onShow={isMj && selectedItem.scope === "shared" ? () => showToTable(selectedItem.data, 2.5, selectedItem.key) : undefined}
            onDeleteWithReturn={isMj && selectedItem.data.link?.map && selectedItem.scope === "shared" ? () => deleteWithReturn(selectedItem) : undefined}
            onCreateInside={
              isMj && canEdit(selectedItem) && selectedItem.data.kind === "model" && !selectedItem.data.link && selectedItem.scope === "shared"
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
                  {visits.length > 0 && <section className="pm-visits" aria-label="Cartes récentes">
                    <h2>Cartes récentes</h2>
                    <div className="pm-chips">{visits.map(place => <Link key={place.key} viewTransition className="pm-chip" to={`/lieux/${place.key}`}>
                      <MapGlyph name="carte" size={14} />{place.name}
                    </Link>)}</div>
                  </section>}
                  {isMj ? (
                    <section aria-labelledby="pm-desc">
                      <h2 id="pm-desc">Description</h2>
                      <AutoText
                        label="Description du lieu" readFirst placeholder="Décris ce lieu…"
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

                  {description!==undefined && (isMj || !!description?.photos?.length) && <section>
                    <Gallery photos={description?.photos} title={map.name}/>
                    {isMj && <details>
                      <summary>Illustrations du lieu</summary>
                      <AutoText label="Images du lieu" placeholder="Une adresse HTTPS par ligne" rows={3}
                        value={description?.photos?.join("\n")??""}
                        onSave={text=>backend.setDoc(paths.description(map.key),{
                          photos:text.split("\n").map(v=>v.trim()).filter(v=>v.startsWith("https://"))
                        },{merge:true})}/>
                    </details>}
                  </section>}
                  {description !== undefined && (isMj || !!description?.ambience) && <section aria-labelledby="pm-sound">
                    <h2 id="pm-sound">Ambiance sonore</h2>
                    <Ambience editable={isMj} value={description?.ambience ?? ""}
                      onSave={ambience => backend.setDoc(paths.description(map.key), { ambience }, {merge:true})} />
                  </section>}
                  {here.length > 0 && (
                    <section aria-labelledby="pm-present">
                      <h2 id="pm-present">
                        Présents ici <span className="num">{here.length}</span>
                      </h2>
                      {[here.filter((p) => !p.data.npc), here.filter((p) => p.data.npc)].map((list, npc) => {
                        if (!list.length) return null;
                        const rows = <ul className="pm-present">
                          {list.map(({ id, data }) => (
                            <li key={id}>
                              <button type="button" className={`pm-present-row${data.hidden ? " is-hidden" : ""}`} style={{ ["--pin" as string]: data.color }} onClick={() => focusPion(id)}>
                                <span className="pm-pion-mark" aria-hidden="true">
                                  {portraitFor(id,data)}
                                </span>
                                <span className="pm-inner-name">{data.name}</span>
                                {data.hidden && <MapGlyph name="masque" size={14} />}
                              </button>
                            </li>
                          ))}
                        </ul>;
                        // au-delà de quelques PNJ, la liste se replie pour laisser voir la suite du carnet
                        return npc && list.length > 6
                          ? <details key="pnj" className="pm-present-npcs"><summary>{list.length} PNJ</summary>{rows}</details>
                          : <div key={npc}>{rows}</div>;
                      })}
                    </section>
                  )}

                  <InChronicle mapKey={map.key} />
                  <Link className="pm-link" to={"/chronique/enquete?centre="+encodeURIComponent("lieu:"+map.key)}>Explorer les liens du lieu</Link>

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
                    <div className="pm-find">
                      <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
                      <input id="pm-search" className="pm-search" type="search" placeholder="Nom ou étiquette…" value={query} onChange={e => setQuery(e.target.value)}
                        onKeyDown={e => {
                          if (e.nativeEvent.isComposing) return;
                          if (e.key === "Enter" && listed.length) {
                            e.preventDefault();
                            openResult(listed[0].key);
                          }
                          if (e.key === "ArrowDown" && listed.length) {
                            e.preventDefault();
                            document.querySelector<HTMLButtonElement>("#pm-results button")?.focus();
                          }
                        }} />
                    </div>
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
                  {(hiddenCount > 0 || query.trim()) && <div className="pm-result-status">
                    <span role="status">{listed.length} résultat{listed.length > 1 ? "s" : ""}</span>
                    <button className="pm-link" type="button" onClick={() => {
                      setQuery(""); setPlane(null); setHiddenIcons(new Set()); setHiddenLayers(new Set());
                      document.getElementById("pm-search")?.focus();
                    }}>Réinitialiser</button>
                  </div>}
                  {sharedPins === undefined ? (
                    <p className="pm-empty">Ouverture des points…</p>
                  ) : pointCount === 0 && !hiddenCount ? (
                    <p className="pm-empty">Aucun point.</p>
                  ) : listed.length === 0 ? (
                    <p className="pm-empty">Aucun point ne correspond.</p>
                  ) : null}
                  <ul id="pm-results" className="pm-list">
                    {listed.map(({ key, id, data, scope }) => (
                      <li key={key}>
                        <button
                          type="button"
                          id={`pm-result-${key}`}
                          onClick={() => openResult(key)}
                          onPointerEnter={e => { if (e.pointerType === "mouse") setPreviewKey(key); }}
                          onPointerLeave={() => setPreviewKey(null)}
                          onFocus={() => setPreviewKey(key)}
                          onBlur={() => setPreviewKey(null)}
                          onKeyDown={e => {
                            if (!["ArrowDown", "ArrowUp", "Escape"].includes(e.key)) return;
                            e.preventDefault();
                            e.stopPropagation();
                            const row = e.currentTarget.parentElement!;
                            if (e.key === "Escape" || (e.key === "ArrowUp" && !row.previousElementSibling)) {
                              document.getElementById("pm-search")?.focus();
                            } else {
                              (e.key === "ArrowDown" ? row.nextElementSibling : row.previousElementSibling)?.querySelector("button")?.focus();
                            }
                          }}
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
                          {characterName(c.data)}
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
                      {map.parent && <label className="field">
                        <span className="field-label">Étage · laisser vide pour un intérieur indépendant</span>
                        <input key={map.floor} defaultValue={map.floor} maxLength={36} placeholder="Rez-de-chaussée…"
                          onKeyDown={e=>{if(e.key==="Enter") e.currentTarget.blur();}}
                          onBlur={e=>{
                            const floor=e.currentTarget.value.trim();
                            if(floor===(map.floor??"")) return;
                            const list=customList.map(m=>{
                              if(m.key!==map.key) return m;
                              const next={...m};
                              if(floor) next.floor=floor;
                              else delete next.floor;
                              return next;
                            });
                            commit([setCustomList(list)],"L’étage n’a pas pu être enregistré.");
                          }}/>
                      </label>}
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
          isPrivate={editing.privateNote || editing.item?.scope === "private"}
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
      {sent ? "Montré à la table" : "Montrer à la table"}
    </button>
  );
}
function ShowViewButton({ onShow }: { onShow(): void }) {
  const [sent, markSent] = useSent();
  const tip = sent ? "Montré à la table" : "Montrer cet endroit";
  return (
    <button
      type="button"
      className={sent ? "is-sent" : ""}
      aria-label={tip}
      onClick={() => {
        onShow();
        markSent();
      }}
    >
      <MapGlyph name="montrer" /><span>{tip}<small>Un repère s’affiche chez les joueurs</small></span>
    </button>
  );
}

/** Fiche d'un pion dans le carnet : nom et couleur (PNJ), visibilité, retrait. */
function Gallery({photos,title}:{photos?:string[];title:string}) {
  if(!Array.isArray(photos) || !photos.length)return null;
  return <div className="pm-gallery">{photos.filter(src=>/^https:\/\//i.test(src)).map((src,i)=>
    <a key={i} href={src} target="_blank" rel="noopener noreferrer">
      <img loading="lazy" src={src} referrerPolicy="no-referrer" alt={title+" · "+(i+1)}/>
    </a>)}</div>;
}

/** Un nouveau PNJ : son nom, et si la table voit déjà le pion. */
function NewNpcForm({ isMj, onCancel, onCreate }: { isMj: boolean; onCancel(): void; onCreate(name: string, shown: boolean): void }) {
  const [name, setName] = useState("");
  const [shown, setShown] = useState(false);
  const create = () => { if (name.trim()) onCreate(name.trim(), shown); };
  return (
    <Dialog title="Nouveau PNJ" onCancel={onCancel} onSubmit={create} actions={<>
      <button type="button" className="btn" onClick={onCancel}>Annuler</button>
      <button type="submit" className="btn btn-primary" disabled={!name.trim()}>Créer et placer</button>
    </>}>
      <label className="field"><span className="field-label">Nom</span>
        <input autoFocus maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      {isMj && <label className="check"><input type="checkbox" checked={shown} onChange={(e) => setShown(e.target.checked)} />Les joueurs voient le pion</label>}
      <p className="field-hint">{isMj ? "Son entrée est créée dans la Chronique, cachée aux joueurs." : "Son entrée est créée dans la Chronique, visible par toute la table."}</p>
    </Dialog>
  );
}

function PionDetail({
  portrait,
  pion,
  fiche,
  fiches,
  onCreateEntry,
  isMj,
  mine,
  canEdit,
  onBack,
  onPatch,
  onRemove,
  onShow,
}: {
  onShow?: () => void;
  portrait: ReactNode;
  pion: Pion;
  fiche?: { id: string; data: Fiche };
  fiches: NpcChoice[];
  onCreateEntry(): void;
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
          {portrait}
        </span>
        <h2>{pion.name}</h2>
      </header>
      <p className="pm-pion-kind">{pion.npc ? "Personnage non joueur" : mine ? "Ton personnage" : "Personnage de la chronique"}</p>
      {fiche && <Link className="pm-pion-fiche" to={`/chronique/pnj/${fiche.id}`}>
        <MapGlyph name="carnet" size={16} />Ouvrir son entrée dans la Chronique
      </Link>}
      {pion.hidden && (
        <p className="pm-hidden-note">
          <MapGlyph name="masque" size={16} />
          Caché aux joueurs
        </p>
      )}
      {canEdit && pion.npc && (
        <details className="pm-management"><summary>Modifier le personnage</summary>
          {isMj && (fiche ? <button type="button" className="pm-link" onClick={() => onPatch({ fiche: "" })}>Détacher de son entrée</button>
            : <div className="field">
              <button type="button" className="pm-link" onClick={onCreateEntry}>Créer son entrée dans la Chronique</button>
              {fiches.length > 0 && <span className="field-label">Ou le relier à une entrée existante</span>}
              <NpcPicker fiches={fiches} onChoose={(id) => {
                const f = fiches.find((x) => x.id === id)!;
                setName(ficheTitle(f.data));
                onPatch({ fiche: id, name: ficheTitle(f.data) });
              }} />
            </div>)}
          <label className="field">
            <span className="field-label">Portrait du PNJ · adresse HTTPS</span>
            <input type="url" defaultValue={pion.portrait??""} onBlur={e=>{
              const portrait=e.target.value.trim();
              if((!portrait||portrait.startsWith("https://")) && portrait!==(pion.portrait??""))onPatch({portrait});
            }}/>
          </label>
          <label className="field">
            <span className="field-label">Nom</span>
            <input value={name} onChange={(e) => setName(e.target.value)} onBlur={rename} onKeyDown={(e) => e.key === "Enter" && rename()} />
          </label>
          {isMj && fiche && <p className="field-hint">{knownAs(pion, ficheTitle(fiche.data)) ? "Donne-lui un autre nom pour cacher son identité aux joueurs." : "Incognito : les joueurs ne voient pas le lien avec son entrée."}</p>}
          <div className="pm-flyout-row" role="group" aria-label="Couleur du pion">
            {PIN_COLORS.map((c) => (
              <button key={c} type="button" className="pm-swatch" style={{ background: c }} aria-pressed={pion.color === c} aria-label={COLOR_NAME[c] ?? c} title={COLOR_NAME[c]} onClick={() => onPatch({ color: c })} />
            ))}
          </div>
          {isMj && <label className="check">
            <input type="checkbox" checked={!!pion.hidden} onChange={(e) => onPatch({ hidden: e.target.checked })} />
            Caché aux joueurs
          </label>}
        </details>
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
  placeName,
  nearbyChoices,
  isMj,
  fav,
  linkLabel,
  onFollow,
  onFav,
  onBack,
  onEdit,
  onMove,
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
  placeName: string;
  nearbyChoices: ReactNode;
  canEdit: boolean;
  isMj: boolean;
  fav: boolean;
  linkLabel: string | null;
  onFollow(): void;
  onFav(): void;
  onBack(): void;
  onEdit(): void;
  onMove?: () => void;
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
  const [portraitFailed, setPortraitFailed] = useState(false);
  const isPin = !data.kind || data.kind === "pin";
  const canFav = data.kind !== "label";
  const canReveal = isMj && canEdit && item.scope === "shared" && !!data.hidden;
  return (
    <div className="pm-detail" style={{ ["--pin" as string]: data.color ?? PIN_COLORS[0] }}>
      <button id="pm-point-back" type="button" className="pm-link" onClick={onBack}>
        <MapGlyph name="retour" size={16} />
        Retour à {placeName}
      </button>
      <header>
        {model ? (
          <div className="pm-detail-preview" aria-hidden="true">
            {portraitFailed ? <img src={modelPreview(model.id)} alt="" width={96} height={96} /> :
              <ModelBoundary onError={() => setPortraitFailed(true)}>
                <Suspense fallback={null}>
                  <ModelPortrait model={model.id} rotation={data.rotation} tint={data.color}/>
                </Suspense>
              </ModelBoundary>}
          </div>
        ) : (
          <span className="pm-list-mark is-large">{isPin ? <PinGlyph icon={pinIcon(data.icon)} size={20} /> : <MapGlyph name="texte" size={20} />}</span>
        )}
        <h2>{data.name}<small>{[isPin ? PIN_ICON_LABEL[pinIcon(data.icon)] : model ? "Modèle 3D" : "Texte",
          item.scope === "private" ? "visible de toi seul" : isMj && (data.hidden ? "caché aux joueurs" : audience ? "visible de " + audience : "visible de la table")].filter(Boolean).join(" · ")}</small></h2>
        {canFav && (
          <button type="button" className={`pm-tool${fav ? " is-fav" : ""}`} aria-pressed={fav} aria-label="Point favori" data-tip="Point favori" onClick={onFav}>
            <MapGlyph name="favori" filled={fav} />
          </button>
        )}
      </header>

      {(data.tags ?? []).length > 0 && (
        <ul className="pm-tags">
          {data.tags!.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
      <Gallery photos={data.photos} title={data.name}/>
      {data.notes && <p className="pm-desc">{data.notes}</p>}
      {!!data.ficheIds?.length && <InChronicle ficheIds={data.ficheIds}/>}
      {nearbyChoices}
      {data.link && (data.sealed || !linkLabel) && (
        <p className="pm-hidden-note">
          <MapGlyph name="prive" size={16} />
          Passage scellé
        </p>
      )}
      {isMj && canEdit && data.link && item.scope === "shared" && (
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

      {(canEdit || (onShow && !data.hidden)) && (
        <div className="pm-detail-actions">
          {canReveal ? <button type="button" className="btn btn-primary" onClick={() => onPatch({ hidden: false, revealedAt: Date.now() })}>
            <MapGlyph name="oeil" size={16} /> Révéler aux joueurs
          </button> : onShow && !data.hidden && <ShowToTable onShow={onShow} />}
          {canEdit && <button type="button" className="btn" onClick={onEdit}>
            <MapGlyph name="editer" size={16} /> Modifier
          </button>}
          {canEdit && onMove && <button id="pm-move-point" type="button" className="btn" onClick={onMove}>
            <MapGlyph name="deplacer" size={16} /> Déplacer
          </button>}
        </div>
      )}
      {canEdit && <details className="pm-management">
        <summary>Autres actions</summary>
      {isMj && item.scope === "shared" && !data.hidden && (
        <div className="pm-sharing">
          <button type="button" className="btn" onClick={() => onPatch({ hidden: true })}>
            <MapGlyph name="masque" size={16} /> Cacher aux joueurs
          </button>
        </div>
      )}
      {canEdit && (
        <div className="pm-remove" onKeyDown={e => {
          if (confirm && e.key === "Escape") {
            e.stopPropagation();
            setConfirm(false);
            requestAnimationFrame(() => document.getElementById("pm-remove-start")?.focus());
          }
        }}>
          {confirm ? (
            <div role="group" aria-labelledby="pm-remove-question">
              <p id="pm-remove-question">Supprimer « {data.name} » ?</p>
              <button autoFocus type="button" className="btn" onClick={() => {
                setConfirm(false);
                requestAnimationFrame(() => document.getElementById("pm-remove-start")?.focus());
              }}>Annuler</button>
              <button type="button" className="btn is-danger" onClick={onDelete}>
                {onDeleteWithReturn ? "Supprimer ici seulement" : "Confirmer la suppression"}
              </button>
              {onDeleteWithReturn && <button type="button" className="btn is-danger" onClick={onDeleteWithReturn}>
                Supprimer avec son retour
              </button>}
            </div>
          ) : (
            <button id="pm-remove-start" type="button" className="pm-link" onClick={e => { e.currentTarget.closest("details")!.open = true; setConfirm(true); }}>
              <MapGlyph name="corbeille" size={16} /> Supprimer
            </button>
          )}
        </div>
      )}
      </details>}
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
