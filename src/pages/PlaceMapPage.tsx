import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useSession } from "../auth/SessionProvider";
import { useBackend, useDoc } from "../data/BackendProvider";
import { REALMS } from "../data/cosmology";
import { MODEL_GROUPS, MODELS, modelById, modelFootprint, modelPreview, type ModelGroup } from "../data/models3d";
import {
  COLOR_NAME,
  HIGHLIGHT_COLORS,
  HIGHLIGHT_WIDTHS,
  PIN_COLORS,
  PIN_ICON_LABEL,
  isBuiltinMap,
  isRevealed,
  mapImage,
  newId,
  paths,
  pinIcon,
  strokePath,
  thin,
  toggleFavorite,
  type CustomMaps,
  type Favorites,
  type Fog,
  type Pin,
  type PinIcon,
  type PlaceMap,
  type PlaceNotes,
  type Stroke,
} from "../data/places";
import { useCollection, useMaps } from "../data/usePlaces";
import { MapGlyph, PinGlyph, type UiGlyph } from "../ui/PinGlyph";
import { PinForm, ZoneForm, type LinkTarget, type ZoneDraft } from "./map/MapForms";
import type { PlacedModel } from "./map/ModelLayer";
import "./place-map.css";

const ModelLayer = lazy(() => import("./map/ModelLayer"));

type Mode = "explorer" | "point" | "texte" | "modele" | "surligner" | "gomme" | "zone" | "brume";
type Scope = "shared" | "private";
type Layer = "traits" | "zones" | "textes" | "modeles" | "prives";
interface View {
  x: number;
  y: number;
  s: number;
}
interface Item {
  key: string;
  id: string;
  scope: Scope;
  data: Pin;
}
type Change = { path: string; next: object | null; prev: object | null };
/** Une étape d'annulation : les documents à remettre dans leur état d'avant (null = à supprimer). */
type UndoStep = { path: string; prev: object | null }[];

const TOOLS: { mode: Mode; label: string; glyph: UiGlyph; key: string; mj?: boolean }[] = [
  { mode: "explorer", label: "Explorer", glyph: "explorer", key: "V" },
  { mode: "point", label: "Placer un point", glyph: "point", key: "P" },
  { mode: "texte", label: "Écrire sur la carte", glyph: "texte", key: "T" },
  { mode: "modele", label: "Poser un modèle 3D", glyph: "modele", key: "M" },
  { mode: "surligner", label: "Surligner", glyph: "surligner", key: "S" },
  { mode: "gomme", label: "Gomme", glyph: "gomme", key: "G" },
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
const WIDTH_LABEL = ["Fin", "Moyen", "Épais"];
const toggleIn = <T,>(set: Set<T>, v: T) => (set.has(v) ? new Set([...set].filter((x) => x !== v)) : new Set([...set, v]));

export function PlaceMapPage() {
  const { place } = useParams();
  const { maps, loaded } = useMaps();
  const map = maps.find((m) => m.key === place);
  if (!map && !loaded) return <p className="sheet-state">Ouverture de la carte…</p>;
  if (!map) return <Navigate to="/lieux" replace />;
  return <PlaceMapView key={map.key} map={map} maps={maps} />;
}

function PlaceMapView({ map, maps }: { map: PlaceMap; maps: PlaceMap[] }) {
  const backend = useBackend();
  const navigate = useNavigate();
  const { user, role } = useSession();
  const isMj = role === "mj";
  const W = map.width;
  const H = map.height;

  const sharedPins = useCollection<Pin>(paths.pins(map.key));
  const strokes = useCollection<Stroke>(paths.strokes(map.key)) ?? [];
  const description = useDoc<{ text?: string }>(paths.description(map.key));
  const notes = useDoc<PlaceNotes>(paths.notes(user.uid, map.key));
  const favorites = useDoc<Favorites>(paths.favorites(user.uid));
  const fog = useDoc<Fog>(paths.fog(map.key));
  const unlocked = useDoc<{ list?: string[] }>("shared/unlocked");
  const custom = useDoc<CustomMaps>(paths.customMaps);

  const [mode, setMode] = useState<Mode>("explorer");
  // sur petit écran, la palette se replie une fois le modèle choisi pour laisser voir la carte
  const [paletteOpen, setPaletteOpen] = useState(true);
  const [hlColor, setHlColor] = useState(HIGHLIGHT_COLORS[0]);
  const [hlWidth, setHlWidth] = useState(HIGHLIGHT_WIDTHS[1]);
  const [fogWidth, setFogWidth] = useState(FOG_WIDTHS[1]);
  const [modelGroup, setModelGroup] = useState<ModelGroup>("Ville moderne");
  const [modelChoice, setModelChoice] = useState(MODELS[0].id);
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ item: Item | null; pin: Pin } | null>(null);
  const [zoneEdit, setZoneEdit] = useState<{ id: string | null; points: { x: number; y: number }[]; draft: ZoneDraft } | null>(null);
  const [zoneDraft, setZoneDraft] = useState<{ x: number; y: number }[]>([]);
  const [drag, setDrag] = useState<{ key: string; x: number; y: number } | null>(null);
  const [draft, setDraft] = useState<Stroke | null>(null);
  const [fogDraft, setFogDraft] = useState<{ x: number; y: number }[] | null>(null);
  const [hiddenIcons, setHiddenIcons] = useState<Set<PinIcon>>(new Set());
  const [hiddenLayers, setHiddenLayers] = useState<Set<Layer>>(new Set());
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [undo, setUndo] = useState<UndoStep[]>([]);
  const [confirm, setConfirm] = useState<"erase" | "fog" | "map" | null>(null);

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
    fail(Promise.all([...step].reverse().map((c) => (c.prev ? backend.setDoc(c.path, c.prev) : backend.deleteDoc(c.path)))), "L'annulation n'a pas abouti.");
  }, [undo, backend, fail]);

  // ---------------------------------------------------------------- éléments de la carte
  const items: Item[] = useMemo(() => {
    const shared = (sharedPins ?? []).map((p) => ({ key: `s:${p.id}`, id: p.id, scope: "shared" as Scope, data: p.data }));
    const mine = Object.entries(notes?.pins ?? {}).map(([id, data]) => ({ key: `p:${id}`, id, scope: "private" as Scope, data }));
    return [...shared, ...mine];
  }, [sharedPins, notes]);

  const visible = useMemo(
    () =>
      items.filter(({ data, scope }) => {
        if (data.hidden && !isMj) return false;
        if (!isMj && scope !== "private" && !isRevealed(fog, data.x * W, data.y * H)) return false;
        if (scope === "private" && hiddenLayers.has("prives")) return false;
        if (data.kind === "label") return !hiddenLayers.has("textes");
        if (data.kind === "model") return !hiddenLayers.has("modeles");
        return !hiddenIcons.has(pinIcon(data.icon));
      }),
    [items, isMj, fog, W, H, hiddenIcons, hiddenLayers],
  );
  const pins = visible.filter((i) => !i.data.kind || i.data.kind === "pin");
  const labels = visible.filter((i) => i.data.kind === "label");
  const models = visible.filter((i) => i.data.kind === "model");
  const zones = strokes.filter((s) => s.data.kind === "zone" && (isMj || !s.data.hidden) && !hiddenLayers.has("zones"));
  const lines = strokes.filter((s) => s.data.kind !== "zone" && !hiddenLayers.has("traits"));
  const selectedItem = items.find((i) => i.key === selected);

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
    const t = setTimeout(() => setRevealing(new Set()), 2200);
    return () => clearTimeout(t);
  }, [visible, sharedPins, fog, isMj]);

  // ---------------------------------------------------------------- vue : déplacer et zoomer
  const viewport = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, s: 1 });
  const [box, setBox] = useState({ w: 1, h: 1 });
  const fit = useRef(1);
  const touched = useRef(false);
  /** Ajuste la carte à la zone visible, en laissant la place du rail d'outils. */
  const recenter = useCallback(() => {
    const el = viewport.current;
    if (!el || el.clientWidth < 2) return;
    const narrow = el.clientWidth < 700 || window.matchMedia("(max-width: 900px)").matches;
    const inset = narrow ? { l: 8, r: 8, t: 8, b: 64 } : { l: 64, r: 16, t: 16, b: 16 };
    const w = el.clientWidth - inset.l - inset.r;
    const h = el.clientHeight - inset.t - inset.b;
    const s = Math.min(w / W, h / H);
    fit.current = s;
    setView({ s, x: inset.l + (w - W * s) / 2, y: inset.t + (h - H * s) / 2 });
  }, [W, H]);
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    recenter();
    const ro = new ResizeObserver(() => {
      setBox({ w: el.clientWidth, h: el.clientHeight });
      // tant que personne n'a bougé la carte, elle reste ajustée à la zone
      if (!touched.current) recenter();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [recenter]);

  const zoomAt = useCallback((factor: number, cx: number, cy: number) => {
    touched.current = true;
    setView((v) => {
      const s = Math.min(fit.current * 10, Math.max(fit.current * 0.8, v.s * factor));
      const k = s / v.s;
      return { s, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k };
    });
  }, []);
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
    return { x: (clientX - r.left - view.x) / view.s, y: (clientY - r.top - view.y) / view.s };
  };
  const clampRel = (p: { x: number; y: number }) => ({ x: Math.min(1, Math.max(0, p.x / W)), y: Math.min(1, Math.max(0, p.y / H)) });

  // ---------------------------------------------------------------- créations et modifications
  const savePin = useCallback(
    (item: Item | null, pin: Pin, toPrivate: boolean) => {
      const id = item?.id ?? newId();
      const data: Pin = { ...pin, updatedBy: user.email, createdBy: pin.createdBy ?? user.email };
      const changes: Change[] = [];
      const notesPath = paths.notes(user.uid, map.key);
      const baseNotes: PlaceNotes = notes ?? {};
      let privPins = { ...(baseNotes.pins ?? {}) };
      // un élément qui change de portée quitte son ancien emplacement
      if (item?.scope === "shared" && toPrivate) changes.push({ path: paths.pin(map.key, id), next: null, prev: item.data });
      if (item?.scope === "private" && !toPrivate) delete privPins[id];
      if (toPrivate) privPins = { ...privPins, [id]: data };
      if (toPrivate || item?.scope === "private") changes.push({ path: notesPath, next: { ...baseNotes, pins: privPins, updatedAt: Date.now() }, prev: notes ?? null });
      if (!toPrivate) changes.push({ path: paths.pin(map.key, id), next: { ...data, updatedAt: Date.now() }, prev: item?.scope === "shared" ? item.data : null });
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
        commit([{ path: paths.notes(user.uid, map.key), next: { ...notes, pins: rest }, prev: notes ?? null }], "L'élément n'a pas pu être supprimé.");
      }
      setSelected(null);
    },
    [commit, map.key, notes, user.uid],
  );
  const updateItem = (item: Item, patch: Partial<Pin>) => savePin(item, { ...item.data, ...patch }, item.scope === "private");

  const closeZone = (points: { x: number; y: number }[]) => {
    setZoneDraft([]);
    if (points.length >= 3) setZoneEdit({ id: null, points, draft: { name: "", color: PIN_COLORS[3] } });
  };

  // ---------------------------------------------------------------- gestes sur la carte
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  // tracé en cours (surligneur ou pinceau de brouillard) : une référence, pour ne rien perdre d'un geste rapide
  const stroke = useRef<{ kind: "line" | "fog"; points: { x: number; y: number }[] } | null>(null);
  const setStroke = (v: typeof stroke.current) => {
    stroke.current = v;
    if (!v) {
      setDraft(null);
      setFogDraft(null);
    } else if (v.kind === "line") setDraft({ color: hlColor, width: hlWidth, points: v.points });
    else setFogDraft(v.points);
  };
  const gesture = useRef<{ moved: boolean; startX: number; startY: number; pinch?: number } | null>(null);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest(".pm-item")) return;
    viewport.current?.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = { moved: true, startX: 0, startY: 0, pinch: Math.hypot(a.x - b.x, a.y - b.y) };
      setStroke(null);
      return;
    }
    gesture.current = { moved: false, startX: e.clientX, startY: e.clientY };
    const p = toImage(e.clientX, e.clientY);
    if (mode === "surligner") setStroke({ kind: "line", points: [p] });
    if (mode === "brume") setStroke({ kind: "fog", points: [p] });
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev || !gesture.current) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (g.pinch && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const r = viewport.current!.getBoundingClientRect();
      zoomAt(d / g.pinch, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
      g.pinch = d;
      return;
    }
    if (Math.hypot(e.clientX - g.startX, e.clientY - g.startY) > 4) g.moved = true;
    if (stroke.current) {
      setStroke({ ...stroke.current, points: [...stroke.current.points, toImage(e.clientX, e.clientY)] });
      return;
    }
    touched.current = true;
    setView((v) => ({ ...v, x: v.x + e.clientX - prev.x, y: v.y + e.clientY - prev.y }));
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (pointers.current.size > 0) return;
    gesture.current = null;
    const done = stroke.current;
    if (done?.kind === "line") {
      setStroke(null);
      const points = thin(done.points, 2);
      if (points.length > 1)
        commit([{ path: paths.stroke(map.key, newId()), next: { color: hlColor, width: hlWidth, points, createdBy: user.email, createdAt: Date.now() }, prev: null }], "Le trait n'a pas pu être enregistré.");
      return;
    }
    if (done?.kind === "fog") {
      const pts = thin(done.points, fogWidth / 6);
      setStroke(null);
      const next: Fog = { enabled: fog?.enabled ?? true, reveals: [...(fog?.reveals ?? []), { w: fogWidth, p: pts.flatMap((p) => [p.x, p.y]) }] };
      commit([{ path: paths.fog(map.key), next, prev: fog ?? null }], "Le brouillard n'a pas pu être enregistré.");
      return;
    }
    if (!g || g.moved) return;
    const p = toImage(e.clientX, e.clientY);
    const rel = clampRel(p);
    const target = (e.target as Element).closest?.("[data-stroke]");
    if (mode === "gomme") {
      if (!target) return;
      const id = target.getAttribute("data-stroke")!;
      const s = strokes.find((x) => x.id === id);
      if (s && (isMj || s.data.createdBy === user.email)) commit([{ path: paths.stroke(map.key, id), next: null, prev: s.data }], "Le trait n'a pas pu être effacé.");
      return;
    }
    if (mode === "point") setEditing({ item: null, pin: { name: "", ...rel, icon: "lieu", color: PIN_COLORS[0], tags: [], notes: "" } });
    else if (mode === "texte") setEditing({ item: null, pin: { kind: "label", name: "", ...rel, color: PIN_COLORS[7], size: 1.6 } });
    else if (mode === "modele") {
      const entry = modelById(modelChoice);
      setSelected(savePin(null, { kind: "model", name: entry?.label ?? "Modèle", ...rel, model: modelChoice, rotation: 0, size: 1 }, false));
    } else if (mode === "zone") {
      const first = zoneDraft[0];
      if (first && zoneDraft.length >= 3 && Math.hypot(first.x - p.x, first.y - p.y) * view.s < 16) closeZone(zoneDraft);
      else setZoneDraft((d) => [...d, p]);
    } else setSelected(null);
  };

  // ---------------------------------------------------------------- éléments : sélectionner et déplacer
  const itemPointer = useRef<{ key: string; moved: boolean; sx: number; sy: number } | null>(null);
  const canDrag = (item: Item) =>
    (mode === "point" && (!item.data.kind || item.data.kind === "pin")) || (mode === "texte" && item.data.kind === "label") || (mode === "modele" && item.data.kind === "model");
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
      return { s, x: el.clientWidth / 2 - it.data.x * W * s, y: el.clientHeight / 2 - it.data.y * H * s };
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
        if (zoneDraft.length) setZoneDraft([]);
        else if (selected) setSelected(null);
        else setMode("explorer");
        return;
      }
      if (e.key === "Enter" && mode === "zone" && zoneDraft.length >= 3) return closeZone(zoneDraft);
      if (e.key === "Delete" && selectedItem) return deleteItem(selectedItem);
      const tool = TOOLS.find((x) => x.key.toLowerCase() === e.key.toLowerCase() && (isMj || !x.mj));
      if (tool) {
        setPaletteOpen(true);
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
    fail(backend.setDoc(paths.favorites(user.uid), { maps: favMaps, pins: favPins, [kind]: toggleFavorite(favorites?.[kind], id) }), "Le favori n'a pas pu être enregistré.");

  const unlockedSet = new Set(unlocked?.list ?? []);
  const links: LinkTarget[] = [
    ...maps.filter((m) => m.key !== map.key).map((m) => ({ value: `map:${m.key}`, label: `Carte · ${m.name}` })),
    ...REALMS.filter((r) => isMj || unlockedSet.has(r.id)).map((r) => ({ value: `realm:${r.id}`, label: `Atlas · ${r.name}` })),
  ];
  const follow = (pin: Pin) => {
    if (pin.link?.map) navigate(`/lieux/${pin.link.map}`);
    else if (pin.link?.realm) navigate("/", { state: { realm: pin.link.realm } });
  };
  const linkLabel = (pin: Pin) => {
    if (pin.link?.map) {
      const m = maps.find((x) => x.key === pin.link!.map);
      return m ? `Ouvrir la carte · ${m.name}` : null;
    }
    if (pin.link?.realm) {
      const r = REALMS.find((x) => x.id === pin.link!.realm);
      return r && (isMj || unlockedSet.has(r.id)) ? `Voir dans l'Atlas · ${r.name}` : null;
    }
    return null;
  };

  const myStrokes = strokes.filter((s) => s.data.kind !== "zone" && s.data.createdBy === user.email);
  const eraseMine = () => {
    setConfirm(null);
    commit(
      myStrokes.map((s) => ({ path: paths.stroke(map.key, s.id), next: null, prev: s.data })),
      "Les traits n'ont pas pu être effacés.",
    );
  };

  const realmName = REALMS.find((r) => r.id === map.realm)?.name ?? "Atlas";
  const iconsPresent = [...new Set(items.filter((i) => !i.data.kind || i.data.kind === "pin").map((i) => pinIcon(i.data.icon)))];
  const q = query.trim().toLowerCase();
  const listed = pins
    .filter(({ data }) => !q || data.name.toLowerCase().includes(q) || (data.tags ?? []).some((t) => t.toLowerCase().includes(q)))
    .sort((a, b) => a.data.name.localeCompare(b.data.name, "fr"));
  const placed: PlacedModel[] = models.map(({ key, data }) => {
    const at = drag?.key === key ? drag : data;
    return { key, model: data.model ?? "", x: at.x * W, y: at.y * H, rotation: data.rotation ?? 0, size: data.size ?? 1, selected: selected === key, hidden: !!data.hidden };
  });
  const showNames = view.s > fit.current * 1.4;
  const tools = TOOLS.filter((t) => isMj || !t.mj);
  const fogOn = !!fog?.enabled;
  const transform = `translate(${view.x}px, ${view.y}px) scale(${view.s})`;
  const fogPath = (pts: { x: number; y: number }[]) => (pts.length === 1 ? `M${pts[0].x} ${pts[0].y}l0.1 0` : strokePath(pts));

  // ---------------------------------------------------------------- rendu
  return (
    <div className="place-map">
      <div className="pm-stage">
        <div ref={viewport} className={`pm-viewport is-${mode}`} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
          <div className="pm-world" style={{ width: W, height: H, transform }}>
            <img src={mapImage(map)} width={W} height={H} alt={`Carte de ${map.name}`} draggable={false} />
            <svg className="pm-strokes" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
              {zones.map(({ id, data }) => (
                <path key={id} className={`pm-zone${data.hidden ? " is-hidden" : ""}`} data-stroke={id} style={{ ["--zone" as string]: data.color }} d={strokePath(data.points ?? []) + "Z"} strokeWidth={2 / view.s} />
              ))}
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

          {placed.length > 0 && box.w > 1 && (
            <Suspense fallback={null}>
              <ModelLayer models={placed} view={view} width={box.w} height={box.h} mapHeight={H} />
            </Suspense>
          )}

          <div className="pm-world pm-world-over" style={{ width: W, height: H, transform }}>
            {(fogOn || fogDraft) && (
              <svg className={`pm-fog${isMj ? " is-mj" : ""}`} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
                <defs>
                  <filter id={`fog-soft-${map.key}`} x="-10%" y="-10%" width="120%" height="120%">
                    <feGaussianBlur stdDeviation="14" />
                  </filter>
                  <mask id={`fog-${map.key}`} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
                    <rect width={W} height={H} fill="white" />
                    <g filter={`url(#fog-soft-${map.key})`} stroke="black" fill="none" strokeLinecap="round" strokeLinejoin="round">
                      {(fog?.reveals ?? []).map((r, i) => {
                        const pts: { x: number; y: number }[] = [];
                        for (let j = 0; j + 1 < r.p.length; j += 2) pts.push({ x: r.p[j], y: r.p[j + 1] });
                        return pts.length ? <path key={i} d={fogPath(pts)} strokeWidth={r.w} /> : null;
                      })}
                      {fogDraft && <path d={fogPath(fogDraft)} strokeWidth={fogWidth} />}
                    </g>
                  </mask>
                </defs>
                <rect width={W} height={H} className="pm-fog-veil" mask={`url(#fog-${map.key})`} />
              </svg>
            )}

            {zones.map(({ id, data }) => {
              const pts = data.points ?? [];
              if (!pts.length) return null;
              const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length;
              const cy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
              // sous le brouillard, le nom d'une zone ne doit pas trahir ce qu'elle cache
              if (!isMj && !isRevealed(fog, cx, cy)) return null;
              return (
                <button
                  key={id}
                  type="button"
                  className={`pm-item pm-zone-name${data.hidden ? " is-hidden" : ""}`}
                  style={{ left: cx, top: cy, ["--zone" as string]: data.color, ["--inv" as string]: 1 / view.s }}
                  disabled={!isMj}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => setZoneEdit({ id, points: pts, draft: { name: data.name ?? "", color: data.color, hidden: data.hidden } })}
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
                  style={{ left: at.x * W, top: at.y * H, width: Math.max(size, 18 / view.s), height: Math.max(size * 0.8, 16 / view.s) }}
                  aria-label={item.data.name}
                  title={item.data.name}
                  {...itemHandlers(item)}
                />
              );
            })}

            {labels.map((item) => {
              const at = drag?.key === item.key ? drag : item.data;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`pm-item pm-label${selected === item.key ? " is-selected" : ""}${item.data.hidden ? " is-hidden" : ""}${revealing.has(item.key) ? " is-revealing" : ""}`}
                  style={{ left: at.x * W, top: at.y * H, color: item.data.color, fontSize: Math.max(22 * (item.data.size ?? 1.6), (8 + 3 * (item.data.size ?? 1.6)) / view.s) }}
                  {...itemHandlers(item)}
                >
                  {item.data.name}
                </button>
              );
            })}

            {pins.map((item) => {
              const { key, data } = item;
              const at = drag?.key === key ? drag : data;
              const cls = ["pm-item", "pm-pin", selected === key && "is-selected", data.hidden && "is-hidden", item.scope === "private" && "is-private", data.link && "is-link", revealing.has(key) && "is-revealing"];
              return (
                <button
                  key={key}
                  type="button"
                  className={cls.filter(Boolean).join(" ")}
                  style={{ left: at.x * W, top: at.y * H, ["--pin" as string]: data.color ?? PIN_COLORS[0], ["--inv" as string]: 1 / view.s }}
                  aria-label={data.name}
                  title={data.name}
                  {...itemHandlers(item)}
                >
                  <span className="pm-pin-mark">
                    <PinGlyph icon={pinIcon(data.icon)} size={14} />
                  </span>
                  {(selected === key || showNames) && <span className="pm-pin-name">{data.name}</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* ---------------------------------------------------------------- barre d'outils */}
        <div className="pm-hud">
          <nav className="pm-rail" aria-label="Outils de la carte">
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
                    setZoneDraft([]);
                  }}
                >
                  <MapGlyph name={t.glyph} />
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
              <button type="button" className="pm-tool" aria-label="Recentrer la carte" data-tip="Recentrer" onClick={() => ((touched.current = false), recenter())}>
                <MapGlyph name="recentrer" />
              </button>
            </div>
          </nav>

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
                  onChange={(e) => commit([{ path: paths.fog(map.key), next: { ...(fog ?? {}), enabled: e.target.checked }, prev: fog ?? null }], "Le brouillard n'a pas pu être enregistré.")}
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
                      commit([{ path: paths.fog(map.key), next: { ...(fog ?? {}), reveals: [] }, prev: fog ?? null }], "Le brouillard n'a pas pu être enregistré.");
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
          {mode === "modele" && paletteOpen && (
            <div className="pm-flyout pm-palette" role="group" aria-label="Modèles 3D">
              <div className="pm-chips" role="tablist" aria-label="Familles">
                {MODEL_GROUPS.map((g) => (
                  <button key={g} type="button" role="tab" aria-selected={modelGroup === g} className="pm-chip" onClick={() => setModelGroup(g)}>
                    {g}
                  </button>
                ))}
              </div>
              <ul className="pm-palette-grid">
                {MODELS.filter((x) => x.group === modelGroup).map((x) => (
                  <li key={x.id}>
                    <button type="button" className="pm-model-tile" aria-pressed={modelChoice === x.id} onClick={() => {
                        setModelChoice(x.id);
                        if (window.matchMedia("(max-width: 900px)").matches) setPaletteOpen(false);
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
          <Link to="/" state={{ realm: map.realm }} className="pm-crumb">
            <MapGlyph name="retour" size={16} />
            {realmName}
          </Link>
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
        </header>

        {selectedItem ? (
          <ItemDetail
            key={selectedItem.key}
            item={selectedItem}
            isMj={isMj}
            fav={favPins.includes(`${map.key}/${selectedItem.id}`)}
            linkLabel={linkLabel(selectedItem.data)}
            onFollow={() => follow(selectedItem.data)}
            onFav={() => toggleFav("pins", `${map.key}/${selectedItem.id}`)}
            onBack={() => setSelected(null)}
            onEdit={() => setEditing({ item: selectedItem, pin: selectedItem.data })}
            onPatch={(patch) => updateItem(selectedItem, patch)}
            onDelete={() => deleteItem(selectedItem)}
          />
        ) : (
          <>
            {(isMj || description?.text) && (
              <section aria-labelledby="pm-desc">
                <h2 id="pm-desc">Description</h2>
                {isMj ? (
                  <AutoText
                    key={description?.text ?? ""}
                    label="Description du lieu"
                    value={description?.text ?? ""}
                    onSave={(text) => fail(backend.setDoc(paths.description(map.key), { text, updatedAt: Date.now() }), "La description n'a pas pu être enregistrée.")}
                  />
                ) : (
                  <p className="pm-desc">{description?.text}</p>
                )}
              </section>
            )}
            <section aria-labelledby="pm-notes">
              <h2 id="pm-notes">Mes notes</h2>
              <AutoText
                key={notes?.text ?? ""}
                label="Mes notes sur ce lieu"
                value={notes?.text ?? ""}
                onSave={(text) => fail(backend.setDoc(paths.notes(user.uid, map.key), { ...(notes ?? {}), text, updatedAt: Date.now() }), "Tes notes n'ont pas pu être enregistrées.")}
              />
            </section>

            <section aria-labelledby="pm-show">
              <h2 id="pm-show">Afficher</h2>
              <div className="pm-chips">
                {LAYERS.map((l) => (
                  <button key={l.id} type="button" className="pm-chip" aria-pressed={!hiddenLayers.has(l.id)} onClick={() => setHiddenLayers((s) => toggleIn(s, l.id))}>
                    {l.label}
                  </button>
                ))}
              </div>
              {iconsPresent.length > 1 && (
                <div className="pm-chips">
                  {iconsPresent.map((i) => (
                    <button key={i} type="button" className="pm-chip has-glyph" aria-pressed={!hiddenIcons.has(i)} onClick={() => setHiddenIcons((s) => toggleIn(s, i))}>
                      <PinGlyph icon={i} size={14} />
                      {PIN_ICON_LABEL[i]}
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section aria-labelledby="pm-pins">
              <h2 id="pm-pins">
                Points <span className="num">{pins.length}</span>
              </h2>
              <label className="visually-hidden" htmlFor="pm-search">
                Chercher un point
              </label>
              <input id="pm-search" className="pm-search" type="search" placeholder="Nom ou étiquette…" value={query} onChange={(e) => setQuery(e.target.value)} />
              {sharedPins === undefined ? (
                <p className="pm-empty">Ouverture des points…</p>
              ) : pins.length === 0 ? (
                <p className="pm-empty">Aucun point.</p>
              ) : listed.length === 0 ? (
                <p className="pm-empty">Aucun point ne correspond.</p>
              ) : null}
              <ul className="pm-list">
                {listed.map(({ key, id, data, scope }) => (
                  <li key={key}>
                    <button type="button" onClick={() => focusItem(key)} style={{ ["--pin" as string]: data.color ?? PIN_COLORS[0] }}>
                      <span className="pm-list-mark">
                        <PinGlyph icon={pinIcon(data.icon)} size={14} />
                      </span>
                      <span className="pm-list-name">{data.name}</span>
                      {scope === "private" && <MapGlyph name="prive" size={14} />}
                      {data.hidden && <MapGlyph name="masque" size={14} />}
                      {data.link && <MapGlyph name="lien" size={14} />}
                      {favPins.includes(`${map.key}/${id}`) && <MapGlyph name="favori" size={14} filled />}
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            {isMj && !isBuiltinMap(map.key) && (
              <section>
                {confirm === "map" ? (
                  <div className="pm-flyout-row">
                    <button
                      type="button"
                      className="btn btn-small is-danger"
                      onClick={() => {
                        const list = (custom?.list ?? []).filter((m) => m.key !== map.key);
                        commit([{ path: paths.customMaps, next: { list }, prev: custom ?? null }], "La carte n'a pas pu être retirée.");
                        navigate("/", { state: { realm: map.realm } });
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
      </aside>

      {editing && (
        <PinForm
          initial={editing.pin}
          isNew={!editing.item}
          isMj={isMj}
          isPrivate={editing.item?.scope === "private"}
          links={links}
          onCancel={() => setEditing(null)}
          onDelete={
            editing.item
              ? () => {
                  deleteItem(editing.item!);
                  setEditing(null);
                }
              : undefined
          }
          onSave={(pin, priv) => {
            const key = savePin(editing.item, pin, priv);
            setEditing(null);
            setSelected(key);
          }}
        />
      )}
      {zoneEdit && (
        <ZoneForm
          initial={zoneEdit.draft}
          isNew={!zoneEdit.id}
          onCancel={() => setZoneEdit(null)}
          onDelete={
            zoneEdit.id
              ? () => {
                  const s = strokes.find((x) => x.id === zoneEdit.id);
                  if (s) commit([{ path: paths.stroke(map.key, s.id), next: null, prev: s.data }], "La zone n'a pas pu être supprimée.");
                  setZoneEdit(null);
                }
              : undefined
          }
          onSave={(z) => {
            const id = zoneEdit.id ?? newId();
            const prev = strokes.find((x) => x.id === id)?.data ?? null;
            const next: Stroke = { kind: "zone", name: z.name, color: z.color, hidden: !!z.hidden, width: 2, points: thin(zoneEdit.points, 1), createdBy: prev?.createdBy ?? user.email };
            commit([{ path: paths.stroke(map.key, id), next, prev }], "La zone n'a pas pu être enregistrée.");
            setZoneEdit(null);
          }}
        />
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
}: {
  item: Item;
  isMj: boolean;
  fav: boolean;
  linkLabel: string | null;
  onFollow(): void;
  onFav(): void;
  onBack(): void;
  onEdit(): void;
  onPatch(patch: Partial<Pin>): void;
  onDelete(): void;
}) {
  const { data } = item;
  const [confirm, setConfirm] = useState(false);
  const [size, setSize] = useState(data.size ?? 1);
  const model = data.kind === "model" ? modelById(data.model) : undefined;
  const isPin = !data.kind || data.kind === "pin";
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
        {isPin && (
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
      {(data.tags ?? []).length > 0 && (
        <ul className="pm-tags">
          {data.tags!.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
      {data.notes && <p className="pm-desc">{data.notes}</p>}
      {linkLabel && (
        <button type="button" className="btn" onClick={onFollow}>
          <MapGlyph name={data.link?.map ? "carte" : "lien"} size={16} />
          {linkLabel}
        </button>
      )}

      {model && (
        <div className="pm-model-controls">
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
      <div className="pm-detail-actions">
        {data.kind !== "model" && (
          <button type="button" className="btn" onClick={onEdit}>
            Modifier
          </button>
        )}
        {confirm ? (
          <button type="button" className="btn is-danger" onClick={onDelete}>
            Supprimer « {data.name} »
          </button>
        ) : (
          <button type="button" className="btn" onClick={() => setConfirm(true)}>
            Supprimer
          </button>
        )}
      </div>
    </div>
  );
}

/** Zone de texte enregistrée quand on la quitte. */
function AutoText({ label, value, onSave }: { label: string; value: string; onSave(text: string): void }) {
  const [text, setText] = useState(value);
  return <textarea className="pm-text" aria-label={label} value={text} rows={4} onChange={(e) => setText(e.target.value)} onBlur={() => text !== value && onSave(text)} />;
}
