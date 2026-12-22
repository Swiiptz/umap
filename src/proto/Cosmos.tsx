import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Line, OrbitControls, Sparkles, Stars } from "@react-three/drei";
import { Firmament, LightDial, RealmAura } from "./CelestialLight";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { REALMS, SONGE, STRATES, isVisible, realmById, type Realm, type Strate } from "../data/cosmology";
export { isVisible };
import { Halo, RealmModel, isLineSkin, seeded, type Skin } from "./realmModels";
import { HorizonAurora } from "./livingModels";

export interface CosmosProps {
  memory?: string;
  earthOnly?: boolean;
  skin: Skin;
  still?: boolean;
  recenter?: number;
  zoom?: { factor: number };
  unlocked: Set<string>;
  reveal: { id: string; at: number } | null;
  selected: string | null;
  onSelect(id: string | null): void;
  overlay: RefObject<HTMLDivElement | null>;
  /** Strate mise en avant (null : vue d'ensemble). */
  focus: Strate | null;
}

/** Royaumes nommés dès la vue d'ensemble ; les autres se nomment au zoom ou dans leur strate. */
const MAJOR = new Set(["earth", "highUmbra", "horizon", "mercury", "saturn", "neptune", "uranus", "pluto", "moon", "venus", "jupiter", "mars"]);

/**
 * Passe de lisibilité des noms : chaque étiquette déclare une priorité ; à chaque image on les
 * projette à l'écran et on n'affiche que celles qui ne chevauchent pas une étiquette plus importante.
 */
interface LabelEntry {
  el: HTMLElement;
  world: THREE.Vector3;
  priority: number; // < 0 : masquée
}
const LABELS = new Map<string, LabelEntry>();

/** Strates posées sur le disque (leurs royaumes s'ancrent au sol). */
const DISC_STRATES = new Set(["proche", "horizon", "lointaine"]);

function LabelLayout() {
  const size = useThree((s) => s.size);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }) => {
    const placed: [number, number, number, number][] = [];
    // un nom déjà affiché garde sa place (bonus de stabilité) : pas de clignotement quand deux noms se frôlent
    const items = [...LABELS.values()]
      .filter((e) => e.priority >= 0)
      .map((e) => ({ e, d: camera.position.distanceTo(e.world), p: e.priority + (e.el.dataset.show === "1" ? 15 : 0) }))
      .sort((a, b) => b.p - a.p || a.d - b.d);
    const shown = new Set<HTMLElement>();
    for (const { e } of items) {
      v.copy(e.world).project(camera);
      if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) continue;
      const x = (v.x * 0.5 + 0.5) * size.width;
      const y = (-v.y * 0.5 + 0.5) * size.height;
      // marge plus large pour apparaître que pour rester : hystérésis
      const pad = e.el.dataset.show === "1" ? 2 : 10;
      const w = e.el.offsetWidth / 2 + pad;
      // deux noms empilés sans air se lisent comme un seul
      const h = e.el.offsetHeight / 2 + pad / 2 + 5;
      const box: [number, number, number, number] = [x - w, y - h, x + w, y + h];
      if (placed.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
      placed.push(box);
      shown.add(e.el);
    }
    for (const e of LABELS.values()) {
      const want = shown.has(e.el) ? "1" : "0";
      if (e.el.dataset.show !== want) {
        e.el.dataset.show = want;
        e.el.inert = want === "0";
      }
    }
  });
  return null;
}

const BACKGROUND: Record<Skin, string> = {
  planetarium: "#060818",
  rosace: "#0b0910",
  carte: "#0f2a2a",
  diagramme: "#000000",
  gravure: "#030616",
};

/** Un royaume est visible s'il est révélé et que son parent l'est aussi. */
export default function Cosmos(props: CosmosProps) {
  const { skin, onSelect } = props;
  return (
    <Canvas
      camera={{ position: [0, 14, 40], fov: 40 }}
      dpr={[1, 1.5]}
      frameloop={props.still ? "demand" : "always"}
      onPointerMissed={() => onSelect(null)}
      gl={{ antialias: true }}
    >
      <color attach="background" args={[BACKGROUND[skin]]} />
      <fog attach="fog" args={[BACKGROUND[skin], 55, 110]} />
      <Lighting skin={skin} />
      <Backdrop skin={skin} />
      {/* le décor gravé est posé à plat : c'est le sol du disque de l'Umbra */}
      {skin === "gravure" ? (
        <FloorGeometry />
      ) : (
        <group position={[0, -0.2, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={1.62}>
          <SkinDecor skin={skin} unlocked={props.unlocked} />
        </group>
      )}
      {skin === "gravure" && <HorizonAurora radius={15.5} dim={props.focus !== null && props.focus !== "horizon" && props.focus !== "lointaine"} />}
      <Strata skin={skin} overlay={props.overlay} focus={props.focus} />
      {REALMS.some(r => r.strate === "songe" && isVisible(r, props.unlocked)) && <Dreaming overlay={props.overlay} focus={props.focus} />}
      {skin === "gravure" && <>
        <LightDial dim={!!props.selected || props.focus === "sombre"} />
        <SeeThroughFloor />
      </>}
      {props.unlocked.has("horizon") && props.focus === "lointaine" && (
        <group position={[0, 14, -40]} scale={1.4}>
          <Shenti skin={skin} />
        </group>
      )}
      {!props.selected && <LeyLines skin={skin} unlocked={props.unlocked} />}
      <Sparkles count={90} scale={[46, 22, 46]} size={1.8} speed={0.15} opacity={0.35} color={skin === "diagramme" ? "#ffffff" : "#e6d6a8"} />
      <Suspense fallback={null}>
        <Realms {...props} />
      </Suspense>
      <LabelLayout />
      {skin === "gravure" && <FlyKeys />}
      <CameraRig memory={props.memory} earthOnly={props.earthOnly} selected={props.selected} focus={props.focus} still={props.still} recenter={props.recenter} zoom={props.zoom} />
    </Canvas>
  );
}

function Lighting({ skin }: { skin: Skin }) {
  if (skin === "carte") {
    return (
      <>
        <hemisphereLight args={["#fff3d6", "#1d3b3a", 1.6]} />
        <directionalLight position={[-6, 10, 12]} intensity={2.2} color="#fff0c8" />
        <directionalLight position={[8, -4, 6]} intensity={0.7} color="#7fd6c8" />
      </>
    );
  }
  if (skin === "rosace") {
    return (
      <>
        <ambientLight intensity={0.5} color="#b9a6d6" />
        <pointLight position={[0, 0, -6]} intensity={80} color="#ffe2b0" />
      </>
    );
  }
  if (skin === "gravure") {
    return (
      <>
        <hemisphereLight args={["#b8c4ff", "#2a2036", 1.3]} />
        <directionalLight position={[-12, 18, 10]} intensity={2.4} color="#ffe6c0" />
        <directionalLight position={[10, 4, -12]} intensity={0.8} color="#8fd6ff" />
      </>
    );
  }
  return <ambientLight intensity={0.4} />;
}

/**
 * Géométrie sacrée gravée dans le sol du disque : filigrane d'or pâle qui tourne très lentement.
 * Troisième plan : elle ne doit jamais concurrencer les royaumes ni les strates.
 */
function FloorGeometry() {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.z += dt * 0.006;
  });
  return (
    <group position={[0, 0.63, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <group ref={ref} scale={1.62}>
        <SacredGeometry ink="#e5c584" opacity={0.34} paper="#0d1026" />
      </group>
    </group>
  );
}

/** Balade : ZQSD / WASD / flèches pour glisser sur le disque, R / F pour monter ou descendre, Maj pour aller vite. */
function FlyKeys() {
  const invalidate = useThree(s => s.invalidate);
  const keys = useRef(new Set<string>());
  const controls = useThree((s) => s.controls) as unknown as OrbitControlsImpl | null;
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.altKey || e.ctrlKey || e.metaKey || t?.closest("input,textarea,select,dialog,[contenteditable=true]")) return;
      keys.current.add(e.code);
      invalidate();
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    const clear = () => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [invalidate]);
  const fwd = useMemo(() => new THREE.Vector3(), []);
  const right = useMemo(() => new THREE.Vector3(), []);
  const move = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    const k = keys.current;
    if (!controls || k.size === 0) return;
    camera.getWorldDirection(fwd);
    fwd.y = 0;
    fwd.normalize();
    right.crossVectors(fwd, camera.up).normalize();
    move.set(0, 0, 0);
    // codes physiques : KeyW est la touche Z sur un clavier AZERTY, KeyA la touche Q
    if (k.has("KeyW") || k.has("ArrowUp")) move.add(fwd);
    if (k.has("KeyS") || k.has("ArrowDown")) move.sub(fwd);
    if (k.has("KeyD") || k.has("ArrowRight")) move.add(right);
    if (k.has("KeyA") || k.has("ArrowLeft")) move.sub(right);
    if (k.has("KeyR") || k.has("PageUp")) move.y += 1;
    if (k.has("KeyF") || k.has("PageDown")) move.y -= 1;
    if (move.lengthSq() === 0) return;
    const speed = (k.has("ShiftLeft") || k.has("ShiftRight") ? 26 : 10) * Math.min(dt, 0.05);
    move.normalize().multiplyScalar(speed);
    camera.position.add(move);
    controls.target.add(move);
    invalidate();
    controls.update();
  });
  return null;
}

/** Fond de chaque habillage. */
function Backdrop({ skin }: { skin: Skin }) {
  if (skin === "carte") return <PaintedNebula />;
  if (skin === "planetarium") return <Stars radius={60} depth={30} count={4000} factor={2.6} saturation={0} fade speed={0.3} />;
  if (skin === "gravure") return <Firmament />;
  if (skin === "rosace") return <Stars radius={70} depth={20} count={900} factor={2} saturation={0.4} fade speed={0.2} />;
  return <Stars radius={70} depth={20} count={600} factor={2} saturation={0} fade speed={0} />;
}

/** Carte peinte : nébuleuse vert-de-gris, cœur clair comme un parchemin, bords sombres et grain. */
function PaintedNebula() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
        fragmentShader: /* glsl */ `
          varying vec2 vUv; uniform float uTime;
          float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
          float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
            return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
          float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<6;i++){ v+=a*n(p); p*=2.03; a*=0.5; } return v; }
          void main(){
            vec2 p = vUv*2.0-1.0; p.x *= 1.1;
            float d = length(p*vec2(1.0,0.82));
            float cloud = fbm(vUv*5.0 + vec2(uTime*0.004, 0.0));
            float swirl = fbm(vUv*11.0 - cloud*2.0);
            vec3 deep = vec3(0.03,0.13,0.14);
            vec3 teal = vec3(0.10,0.42,0.40);
            vec3 parchment = vec3(0.70,0.74,0.55);
            vec3 moss = vec3(0.42,0.50,0.30);
            vec3 col = mix(parchment, moss, smoothstep(0.1, 0.9, cloud));
            col = mix(col, teal, smoothstep(0.35, 0.85, d + (swirl-0.5)*0.35));
            col = mix(col, deep, smoothstep(0.75, 1.15, d + (cloud-0.5)*0.3));
            float grain = h(vUv*900.0) * 0.06;
            float stains = smoothstep(0.55, 0.75, fbm(vUv*3.0+7.0)) * 0.18;
            col = col * (1.0 - stains) - grain + 0.03;
            gl_FragColor = vec4(col, 1.0);
          }`,
        depthWrite: false,
      }),
    [],
  );
  useFrame((_, dt) => {
    mat.uniforms.uTime.value += dt;
  });
  return (
    <mesh position={[0, -1, -6]} material={mat}>
      <planeGeometry args={[58, 52]} />
    </mesh>
  );
}

/** Décor propre à chaque habillage (tracerie de rosace, géométrie sacrée, Shenti, constellations). */
function SkinDecor({ skin, unlocked }: { skin: Skin; unlocked: Set<string> }) {
  return (
    <>
      {skin === "rosace" && <Tracery />}
      {skin === "diagramme" && <SacredGeometry />}
      {skin === "gravure" && <SacredGeometry ink="#d8c79c" opacity={0.42} paper="#0d1026" />}
      {skin === "gravure" && <Constellations unlocked={unlocked} />}
      {skin === "planetarium" && <Constellations unlocked={unlocked} />}
    </>
  );
}

/** Rosace : plombs et pierre du vitrail, cercles et rayons qui cloisonnent les royaumes. */
function Tracery() {
  const lead = "#1a1414";
  const stone = "#5e5448";
  const circle = (r: number, n = 160) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return [Math.cos(a) * r, Math.sin(a) * r * 1.05, -0.9] as [number, number, number];
    });
  const spokes = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2 + Math.PI / 2;
    return [
      [Math.cos(a) * 2.6, Math.sin(a) * 2.6, -0.9],
      [Math.cos(a) * 10.2, Math.sin(a) * 10.7, -0.9],
    ] as [number, number, number][];
  });
  const roundels = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    return { c: [Math.cos(a) * 11.4, Math.sin(a) * 12, -0.9] as const, pts: circle(0.75, 40) };
  });
  return (
    <group>
      {/* vitraux éteints derrière les plombs */}
      <mesh position={[0, 0, -1.2]}>
        <circleGeometry args={[12.4, 96]} />
        <meshStandardMaterial color="#120f1a" emissive="#1c1530" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, -1.1]}>
        <ringGeometry args={[12.4, 13.6, 96]} />
        <meshStandardMaterial color={stone} roughness={0.95} />
      </mesh>
      {[2.6, 6.2, 10.3].map((r) => (
        <Line key={r} points={circle(r)} color={lead} lineWidth={5} />
      ))}
      {spokes.map((s, i) => (
        <Line key={i} points={s} color={lead} lineWidth={5} />
      ))}
      {roundels.map((r, i) => (
        <group key={i} position={[r.c[0], r.c[1], 0]}>
          <Line points={r.pts} color={lead} lineWidth={4} />
        </group>
      ))}
    </group>
  );
}

/** Diagramme : hexagramme, cercles, lotus autour de la Terre, Hélios et les phases de Luna. */
function SacredGeometry({ ink = "#f4f1ea", opacity = 1, paper = "#000000" }: { ink?: string; opacity?: number; paper?: string }) {
  const faded = opacity < 1;
  const circle = (r: number, cx = 0, cy = 0, n = 180) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, -0.5] as [number, number, number];
    });
  const triangle = (r: number, rot: number) =>
    Array.from({ length: 4 }, (_, i) => {
      const a = rot + (i / 3) * Math.PI * 2;
      return [Math.cos(a) * r, Math.sin(a) * r, -0.5] as [number, number, number];
    });
  const petals = useMemo(() => {
    const out: [number, number, number][][] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const pts: [number, number, number][] = [];
      for (let t = 0; t <= 24; t++) {
        const u = t / 24;
        const w = Math.sin(u * Math.PI) * 0.45;
        const r = 1.75 + u * 1.25;
        const da = w / r;
        pts.push([Math.cos(a + da) * r, Math.sin(a + da) * r, -0.4]);
      }
      for (let t = 24; t >= 0; t--) {
        const u = t / 24;
        const w = Math.sin(u * Math.PI) * 0.45;
        const r = 1.75 + u * 1.25;
        const da = -w / r;
        pts.push([Math.cos(a + da) * r, Math.sin(a + da) * r, -0.4]);
      }
      out.push(pts);
    }
    return out;
  }, []);
  const sunRays = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return [
      [-10.5 + Math.cos(a) * 1.1, 10.2 + Math.sin(a) * 1.1, -0.5],
      [-10.5 + Math.cos(a) * 1.6, 10.2 + Math.sin(a) * 1.6, -0.5],
    ] as [number, number, number][];
  });
  const moons: [number, number][] = [[-11.5, 5.5], [11.5, 5.5], [-11.5, -9.5], [11.5, -9.5]];
  return (
    <group>
      <Line points={circle(11.8)} color={ink} lineWidth={2.2} transparent={faded} opacity={opacity} />
      <Line points={circle(12.15)} color={ink} lineWidth={1} transparent={faded} opacity={opacity} />
      <Line points={triangle(11.8, Math.PI / 2)} color={ink} lineWidth={faded ? 1.1 : 1.6} transparent={faded} opacity={faded ? .16 : opacity} />
      <Line points={triangle(11.8, -Math.PI / 2)} color={ink} lineWidth={faded ? 1.1 : 1.6} transparent={faded} opacity={faded ? .16 : opacity} />
      {[3.4, 5.6, 8.6].map((r) => (
        <Line key={r} points={circle(r)} color={ink} lineWidth={0.8} transparent opacity={0.55 * opacity} />
      ))}
      {petals.map((p, i) => (
        <Line key={i} points={p} color={ink} lineWidth={1.2} transparent={faded} opacity={opacity} />
      ))}
      <Line points={circle(0.8, -10.5, 10.2)} color={ink} lineWidth={1.6} transparent={faded} opacity={opacity} />
      {sunRays.map((r, i) => (
        <Line key={i} points={r} color={ink} lineWidth={1.4} transparent={faded} opacity={opacity} />
      ))}
      {moons.map(([x, y], i) => (
        <group key={i}>
          <Line points={circle(0.7, x, y, 60)} color={ink} lineWidth={1.4} transparent={faded} opacity={opacity} />
          <mesh position={[x + (i % 2 ? -0.25 : 0.25), y, -0.45]}>
            <circleGeometry args={[0.62, 40]} />
            <meshBasicMaterial color={ink} transparent={faded} opacity={opacity} />
          </mesh>
          <mesh position={[x + (i % 2 ? -0.5 : 0.5), y, -0.44]}>
            <circleGeometry args={[0.6, 40]} />
            <meshBasicMaterial color={paper} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Planétarium : les royaumes révélés se relient en constellations, comme sur une coupole projetée. */
function Constellations({ unlocked }: { unlocked: Set<string> }) {
  const segments = useMemo(() => {
    const vis = REALMS.filter((r) => isVisible(r, unlocked) && r.shape !== "horizon" && r.shape !== "ink");
    const out: [THREE.Vector3, THREE.Vector3][] = [];
    for (const a of vis) {
      const near = vis
        .filter((b) => b !== a)
        .map((b) => ({ b, d: Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]) }))
        .sort((x, y) => x.d - y.d)
        .slice(0, 2);
      for (const { b, d } of near) {
        if (d < 7.5 && a.id < b.id) out.push([new THREE.Vector3(...a.pos), new THREE.Vector3(...b.pos)]);
      }
    }
    return out;
  }, [unlocked]);
  return (
    <group>
      {segments.map(([a, b], i) => (
        <Line key={i} points={[a, b]} color="#9fb8ff" lineWidth={1} dashed dashSize={0.25} gapSize={0.18} transparent opacity={0.6} />
      ))}
    </group>
  );
}

/** Les trois Shenti aux bords du cosmos : spirales du Wyld, toile du Weaver, tentacules du Wyrm. */
function Shenti({ skin }: { skin: Skin }) {
  const line = isLineSkin(skin);
  const ink = skin === "diagramme" ? "#f4f1ea" : skin === "gravure" ? "#d8c79c" : null;
  const wyld = useMemo(() => {
    const rand = seeded("wyld");
    return Array.from({ length: 9 }, (_, k) => {
      const cx = -12 + rand() * 4;
      const cy = 3 + k * 1.2;
      const pts: THREE.Vector3[] = [];
      for (let t = 0; t < 70; t++) {
        const a = t * 0.22;
        const r = 0.05 + t * 0.018;
        pts.push(new THREE.Vector3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, -0.6));
      }
      return { pts, color: ["#e0566a", "#f0c050", "#5fd3c6", "#9f7fe0"][k % 4] };
    });
  }, []);
  const weaver = useMemo(() => {
    const c = new THREE.Vector3(14, 2, -0.6);
    const lines: THREE.Vector3[][] = [];
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * 0.55 + (i / 8) * Math.PI * 0.9;
      lines.push([c, new THREE.Vector3(c.x + Math.cos(a) * 6, c.y + Math.sin(a) * 9, -0.6)]);
    }
    for (let r = 1; r <= 5; r++) {
      const ring: THREE.Vector3[] = [];
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI * 0.55 + (i / 8) * Math.PI * 0.9;
        ring.push(new THREE.Vector3(c.x + Math.cos(a) * r * 1.2, c.y + Math.sin(a) * r * 1.8, -0.6));
      }
      lines.push(ring);
    }
    return lines;
  }, []);
  const wyrm = useMemo(() => {
    const rand = seeded("wyrm");
    return Array.from({ length: 7 }, () => {
      const x0 = -11 + rand() * 6;
      const pts = Array.from({ length: 6 }, (_, k) => new THREE.Vector3(x0 + Math.sin(k + rand() * 3) * 1.2, -14 + k * 1.4, -0.8 + rand()));
      const curve = new THREE.CatmullRomCurve3(pts);
      return { tube: new THREE.TubeGeometry(curve, 48, 0.22 * (0.6 + rand() * 0.6), 6, false), path: curve.getPoints(80) };
    });
  }, []);
  const engraved = skin === "gravure";
  return (
    <group>
      {wyld.map((w, i) => (
        <Line key={i} points={w.pts} color={engraved ? w.color : ink ?? w.color} lineWidth={line || engraved ? 1.2 : 2.4} transparent opacity={engraved ? 0.4 : 0.85} />
      ))}
      {weaver.map((l, i) => (
        <Line key={i} points={l} color={ink ?? "#cfd8e6"} lineWidth={1} transparent opacity={engraved ? 0.35 : 0.6} />
      ))}
      {wyrm.map(({ tube: g, path }, i) =>
        engraved ? (
          <group key={i}>
            <Line points={path} color="#b0506a" lineWidth={2.2} transparent opacity={0.55} />
            <Line points={path.map((p) => p.clone().add(new THREE.Vector3(0.18, 0, 0)))} color="#b0506a" lineWidth={0.8} transparent opacity={0.35} />
          </group>
        ) : line ? (
          <lineSegments key={i} geometry={new THREE.EdgesGeometry(g, 40)}>
            <lineBasicMaterial color={ink ?? "#8fd07a"} />
          </lineSegments>
        ) : (
          <mesh key={i} geometry={g}>
            <meshStandardMaterial color="#2f4a2a" emissive={skin === "rosace" ? "#3a6a2a" : "#0a1408"} roughness={0.8} flatShading />
          </mesh>
        ),
      )}
    </group>
  );
}

/** Royaumes révélés, avec leur apparition animée et leur étiquette. */
function Realms({ skin, unlocked, reveal, selected, onSelect, overlay, focus, still }: CosmosProps) {
  return (
    <group>
      {REALMS.filter((r) => isVisible(r, unlocked)).map((r) => (
        <RealmNode
          key={`${r.id}-${skin}`}
          realm={r}
          skin={skin}
          revealAt={!still && reveal?.id === r.id ? reveal.at : null}
          selected={selected === r.id}
          onSelect={onSelect}
          overlay={overlay}
          focus={focus}
        />
      ))}
    </group>
  );
}

/** Rose à neuf branches, tracée autour du royaume pendant la révélation. */
function DiscoverySeal({ at, size, color }: { at: number; size: number; color: string }) {
  const seal = useRef<THREE.LineSegments>(null);
  const ink = useRef<THREE.LineBasicMaterial>(null);
  const lines = useMemo(() => {
    const points: number[] = [];
    const point = (angle: number, radius: number) => points.push(Math.cos(angle)*radius, 0, Math.sin(angle)*radius);
    const turn = 2*Math.PI;
    for (let i=0; i<144; i++) {
      const a = i*turn/144;
      point(a,1);
      point(a+turn/144,1);
      if (i%2 === 0) {
        point(a,1.04);
        point(a,i%16 === 0 ? 1.24 : 1.10);
      }
      if (i%16 === 0) {
        point(a,1);
        point(a+turn*4/9,1);
      }
    }
    return new Float32Array(points);
  }, []);
  useFrame(() => {
    if (!seal.current || !ink.current) return;
    const t = Math.min(1, (performance.now()-at)/2400);
    seal.current.visible = t < 1;
    if (t >= 1) return;
    const draw = 1 - (1 - Math.min(1,t*2.2))**3;
    seal.current.geometry.setDrawRange(0, 2*Math.floor(draw*lines.length/6));
    seal.current.scale.setScalar(size*(1.15+draw*.75+t*.45));
    seal.current.rotation.y = Math.PI*(1-draw)*.4 - t*.45;
    ink.current.opacity = .85 * Math.min(1,t*9,(1-t)*2.5);
  });
  return <lineSegments ref={seal} position-y={-size*.52}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[lines,3]} /></bufferGeometry>
    <lineBasicMaterial ref={ink} transparent opacity={0} color={color} depthWrite={false} toneMapped={false}/>
  </lineSegments>;
}

function RealmNode({
  realm,
  skin,
  revealAt,
  selected,
  onSelect,
  overlay,
  focus,
}: {
  realm: Realm;
  skin: Skin;
  revealAt: number | null;
  selected: boolean;
  onSelect(id: string): void;
  overlay: RefObject<HTMLDivElement | null>;
  focus: Strate | null;
}) {
  const label = useRef<HTMLButtonElement>(null);
  const world = useMemo(() => new THREE.Vector3(...realm.pos), [realm.pos]);
  const labelWorld = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => () => void LABELS.delete(realm.id), [realm.id]);
  const ref = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  const leaving = useRef<ReturnType<typeof setTimeout> | null>(null);
  const highlight = (on: boolean) => {
    if (leaving.current !== null) clearTimeout(leaving.current);
    if (on) setHover(true);
    else leaving.current = setTimeout(() => setHover(false), 80);
  };
  useEffect(() => () => { if (leaving.current !== null) clearTimeout(leaving.current); }, []);
  const isRing = realm.shape === "horizon";
  const bob = useMemo(() => seeded(realm.id)() * Math.PI * 2, [realm.id]);

  useEffect(() => {
    if (!hover) return;
    document.body.style.cursor = "pointer";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hover]);

  useFrame(({ clock, camera }) => {
    // divulgation progressive des noms : grands royaumes toujours, les autres dans leur strate ou de près
    const el = label.current;
    if (el) {
      // le sol du disque sépare les mondes : on ne nomme pas ce qui est de l'autre côté
      const otherSide = (realm.strate === "sombre") !== (camera.position.y < -0.3);
      const near = !otherSide && camera.position.distanceTo(world) < 19;
      const inFocus = focus !== null && realm.strate === focus;
      const major = MAJOR.has(realm.id);
      const priority = selected
        ? 100
        : hover
          ? 90
          : realm.id === "earth"
            ? 80
            : inFocus
              ? 70
              : focus === null && major
                ? 60
                : near
                  ? 40
                  : -1;
      let entry = LABELS.get(realm.id);
      if (!entry || entry.el !== el) {
        entry = { el, world: labelWorld, priority };
        LABELS.set(realm.id, entry);
      }
      entry.priority = otherSide && !selected && !hover ? -1 : priority;
      labelWorld.set(world.x, world.y + labelHeight, world.z);
    }
    const g = ref.current;
    if (!g) return;
    let k = 1;
    if (revealAt !== null) {
      const t = THREE.MathUtils.clamp((performance.now() - revealAt - 220) / 1200, 0, 1);
      k = Math.max(.001,t*t*(3-2*t));
    }
    const target = (selected ? 1.08 : hover ? 1.035 : 1) * k;
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, target * realm.size, revealAt !== null && k < 1 ? 1 : 0.15));
    if (!isRing && realm.shape !== "ink") g.position.y = Math.sin(clock.elapsedTime * 0.6 + bob) * 0.08;
  });

  const labelOffset = realm.shape === "chalice" ? 6.35 : realm.shape === "storm" ? 0.9 : realm.shape === "bowl" ? 0.55 : realm.shape === "ink" ? 0.2 : realm.shape === "orb" ? 1.5 : realm.shape === "earth" ? 1.75 : 1.3;

  const labelHeight = isRing ? realm.size * 1.12 + 0.4 : labelOffset * realm.size;
  return (
    <group position={realm.pos}>
      {skin === "gravure" && <RealmAura realm={realm} active={selected || hover}
        revealing={revealAt !== null && performance.now() - revealAt < 1600} />}
      {/* Zone fixe indépendante du flottement, de l'échelle et des effets transparents. */}
      <mesh scale={realm.size} position-y={realm.shape === "chalice" ? 2.5 * realm.size : 0}
        onClick={(e) => {
          if (e.delta > 5) return;
          e.stopPropagation();
          onSelect(realm.id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          highlight(true);
        }}
        onPointerOut={() => highlight(false)}
      >
        {realm.shape === "chalice" ? <capsuleGeometry args={[1.18, 3.25, 6, 14]}/> :
          <sphereGeometry args={[realm.shape === "earth" ? 1.29 : 1.07, 24, 16]} />}
        {/* touchée par la souris, jamais dessinée */}
        <meshBasicMaterial visible={false} />
      </mesh>
      <group ref={ref} scale={revealAt !== null ? 0.001 : realm.size}>
        <Suspense fallback={<Halo color={realm.accent} size={2.6} opacity={.8} />}>
          <RealmModel realm={realm} skin={skin} />
        </Suspense>
      </group>
      {/* ancrage : un fil de lumière jusqu'au sol et un cercle qui marque sa place sur la carte */}
      {skin === "gravure" && DISC_STRATES.has(realm.strate) && (
        <group>
          <Line points={[[0, -realm.pos[1] - 0.18, 0], [0, -realm.size * 0.9, 0]]} color={realm.accent} lineWidth={1} transparent opacity={0.35} />
          <mesh position={[0, -realm.pos[1] - 0.17, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[realm.size * 0.55, realm.size * 0.62, 48]} />
            <meshBasicMaterial color={realm.accent} transparent opacity={selected || hover ? 0.9 : 0.4} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      )}
      {revealAt !== null && <DiscoverySeal at={revealAt} size={realm.size} color={skin === "gravure" ? "#e4c990" : realm.accent}/>}
      <Html portal={overlay as RefObject<HTMLElement>} position={[0, labelHeight, 0]} center zIndexRange={[10, 0]}>
          <button
            ref={label}
            type="button"
            className={`realm-label realm-label-${skin}${selected ? " is-selected" : ""}${MAJOR.has(realm.id) ? " is-major" : ""}`}
            style={{ ["--realm" as string]: realm.accent }}
            onPointerEnter={() => highlight(true)}
            onPointerLeave={() => highlight(false)}
            onClick={() => onSelect(realm.id)}
          >
            {realm.name.split(" —")[0]}
          </button>
      </Html>
    </group>
  );
}

/** Caméra : vue d'ensemble plongeante ; chaque strate a son point de vue ; un royaume choisi attire la caméra. */
const ELEVATION = 0.58;

/** Points de vue par strate : cible, distance, inclinaison (radians au-dessus du disque). */
const VIEWS: Record<Strate, { target: [number, number, number]; dist: number; elev: number }> = {
  centre: { target: [0, 0, 0], dist: 12, elev: 0.6 },
  proche: { target: [0, 0, 0], dist: 24, elev: 0.85 },
  horizon: { target: [0, 0, 0], dist: 36, elev: 0.8 },
  lointaine: { target: [0, 0, 0], dist: 52, elev: 0.62 },
  haut: { target: [0, 8.6, 0], dist: 15, elev: 0.3 },
  songe: { target: SONGE, dist: 13, elev: 0.32 },
  sombre: { target: [0, -8.6, 0], dist: 17, elev: -0.12 },
};

/** Rayon de chaque strate (bord extérieur), pour la cadrer à l'écran. */
const STRATE_RADIUS: Record<Strate, number> = { centre: 3.5, proche: 9.5, horizon: 15.4, lointaine: 22, haut: 5, songe: 4.2, sombre: 6.5 };

function CameraRig({ memory, earthOnly, selected, focus, recenter, zoom, still }: Pick<CosmosProps, "memory" | "earthOnly" | "selected" | "focus" | "recenter" | "zoom" | "still">) {
  const controls = useRef<OrbitControlsImpl>(null);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const scene = useThree((s) => s.scene);
  const flight = useRef<number | null>(null);
  const from = useRef(new THREE.Vector3());
  const fromCam = useRef(new THREE.Vector3());
  const initialized = useRef(false);
  const goal = useRef(new THREE.Vector3());
  const goalCam = useRef(new THREE.Vector3());
  const home = useRef(44);
  const resumed = useRef(false);
  useEffect(()=>{
    const c=controls.current;
    if(!c || !memory) return;
    const store=()=>{
      if(flight.current!==null) return;
      try {
        sessionStorage.setItem(memory,JSON.stringify({position:camera.position.toArray(),target:c.target.toArray(),selected,focus,earthOnly}));
      } catch { /* Stockage privé désactivé */ }
    };
    c.addEventListener("end",store);
    window.addEventListener("pagehide",store);
    return ()=>{c.removeEventListener("end",store);window.removeEventListener("pagehide",store);};
  },[camera,memory,selected,focus,earthOnly]);

  // cadrage d'ensemble : tout le disque tient à l'écran, quelle que soit la forme de la fenêtre
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    // en portrait, un objectif plus large : le disque tient en largeur sans reculer à perte de vue
    const fov = aspect < 0.8 ? 56 : aspect < 1.2 ? 48 : 40;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    home.current = Math.min(100, Math.max(17.6 / t, 23 / (t * aspect)));
    // le brouillard suit la distance : il estompe l'arrière du disque sans jamais avaler le devant
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.near = home.current + 12;
      scene.fog.far = home.current + 75;
    }
  }, [size.width, size.height, camera, scene]);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    if(!resumed.current && memory && !recenter) {
      try {
        const saved=JSON.parse(sessionStorage.getItem(memory)??"null");
        if(saved && saved.selected===selected && saved.focus===focus && saved.earthOnly===earthOnly &&
          [saved.position,saved.target].every(v=>Array.isArray(v) && v.length===3 && v.every(Number.isFinite))) {
          goal.current.fromArray(saved.target);
          goalCam.current.fromArray(saved.position);
          c.target.copy(goal.current);
          camera.position.copy(goalCam.current);
          c.update();
          initialized.current=true;
          flight.current=null;
          return;
        }
      } catch { /* Utiliser le cadrage par défaut. */ }
    }
    resumed.current=true;
    if(memory && recenter) {
      try {sessionStorage.removeItem(memory);} catch { /* facultatif */ }
    }
    const az = !focus && !selected ? 0 : Math.atan2(camera.position.x - c.target.x, camera.position.z - c.target.z);
    const place = (target: [number, number, number], dist: number, elev: number) => {
      goal.current.set(...target);
      goalCam.current.set(
        target[0] + Math.sin(az) * Math.cos(elev) * dist,
        target[1] + Math.sin(elev) * dist,
        target[2] + Math.cos(az) * Math.cos(elev) * dist,
      );
    };
    const r = selected ? realmById.get(selected) : null;
    if (r) {
      // on se pose à l'extérieur du royaume (côté bord du disque), un peu au-dessus, regard vers le centre :
      // la trajectoire ne traverse ni la Terre ni le Haut-Umbra
      const radial = Math.hypot(r.pos[0], r.pos[2]);
      const yaw = radial > 0.5 ? Math.atan2(r.pos[0], r.pos[2]) : Math.atan2(camera.position.x - c.target.x, camera.position.z - c.target.z);
      const d = (r.shape === "chalice" ? 9 : Math.max(3, r.size * (r.shape === "serpent" ? 7 : 5.3)))
        * (size.width < 900 ? 1.23 : 1); // assez près pour voir la miniature
      const elev = r.strate === "sombre" ? 0.35 : 0.55;
      goal.current.set(...r.pos);
      if (r.shape === "chalice") goal.current.y += r.size * 2.55;
      if (size.width < 900) goal.current.y -= d * .23;
      goalCam.current.set(
        r.pos[0] + Math.sin(yaw) * Math.cos(elev) * d,
        r.pos[1] + Math.sin(elev) * d + (r.shape === "chalice" ? 1.8 : 0),
        r.pos[2] + Math.cos(yaw) * Math.cos(elev) * d,
      );
      if (size.width >= 900) {
        const offset = new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw)).multiplyScalar(-d * .085);
        goalCam.current.add(offset);
        goal.current.add(offset);
      }
    } else if (focus) {
      const v = VIEWS[focus];
      // cadrer la strate selon la forme de l'écran : en hauteur sur grand écran, en largeur en portrait
      const cam = camera as THREE.PerspectiveCamera;
      const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      const aspect = size.width / size.height;
      const fitWidth = (STRATE_RADIUS[focus] * (aspect < 1 ? 0.95 : 1.1)) / (t * aspect);
      place(v.target, Math.min(95, Math.max(v.dist, fitWidth)), v.elev);
    } else {
      place([0, 0, 0], earthOnly ? Math.min(home.current, size.width < 900 ? 20 : 26) : home.current, ELEVATION);
    }
    if (!initialized.current || still) {
      initialized.current = true;
      c.target.copy(goal.current);
      camera.position.copy(goalCam.current);
      c.update();
      flight.current = null;
    } else {
      from.current.copy(c.target);
      fromCam.current.copy(camera.position);
      flight.current = performance.now();
    }
  }, [earthOnly, selected, focus, camera, size.width, size.height, recenter, still]);

  useEffect(() => {
    const c = controls.current;
    if (!zoom || !c) return;
    const dist = camera.position.distanceTo(c.target);
    if (!dist) return;
    flight.current = null;
    camera.position.sub(c.target).setLength(THREE.MathUtils.clamp(dist * zoom.factor, 1.6, 106)).add(c.target);
    c.update();
  }, [zoom, camera]);

  useFrame(() => {
    const c = controls.current;
    if (!c || flight.current === null) return;
    const t = Math.min(1, (performance.now() - flight.current) / 1050);
    const k = t * t * (3 - 2 * t);
    c.target.lerpVectors(from.current, goal.current, k);
    camera.position.lerpVectors(fromCam.current, goalCam.current, k);
    camera.position.y += (focus === "sombre" ? -1 : 1) * Math.sin(t*Math.PI) * Math.min(4, fromCam.current.distanceTo(goalCam.current)*.12);
    c.update();
    if (t >= 1) flight.current = null;
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={[0, 0, 0]}
      onStart={() => { flight.current = null; }}
      enableDamping={!still}
      dampingFactor={0.08}
      minDistance={1.6}
      maxDistance={106}
      minPolarAngle={0.1}
      maxPolarAngle={Math.PI - 0.3}
      enablePan
      screenSpacePanning={false}
      panSpeed={1.2}
    />
  );
}

/** Les strates : des bandes au sol (proche, Horizon, lointaine), l'Horizon en anneau d'or, l'axe du monde. */
/**
 * Masque radial en niveaux de gris (alphaMap) pour un anneau [r0, r1] dont les bords se fondent sur `feather`.
 * Le maillage va de r0 - feather à r1 + feather ; ses UV couvrent le carré du rayon extérieur.
 */
const FADE_CACHE = new Map<string, THREE.CanvasTexture>();
function fadeRing(r0: number, r1: number, feather: number) {
  const key = `${r0}:${r1}:${feather}`;
  const hit = FADE_CACHE.get(key);
  if (hit) return hit;
  const size = 512;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const outer = r1 + feather;
  const at = (r: number) => Math.min(1, Math.max(0, r / outer));
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  // rampe douce (smoothstep approché en 4 paliers) de chaque côté
  const ramp = (from: number, to: number, rising: boolean) => {
    for (const [t, v] of [[0, 0], [0.25, 0.16], [0.5, 0.5], [0.75, 0.84], [1, 1]] as const) {
      const a = rising ? v : 1 - v;
      grad.addColorStop(at(from + (to - from) * t), `rgb(${Math.round(a * 255)},${Math.round(a * 255)},${Math.round(a * 255)})`);
    }
  };
  if (r0 <= 0) grad.addColorStop(0, "#fff");
  else ramp(r0 - feather, r0 + feather, true);
  ramp(r1 - feather, r1 + feather, false);
  g.fillStyle = "#000";
  g.fillRect(0, 0, size, size);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  FADE_CACHE.set(key, tex);
  return tex;
}

/**
 * Le sol translucide est tracé à l'ordre FLOOR_ORDER. Tout ce qui est transparent et entièrement
 * sous le disque (traits, halos, étincelles de l'Underworld) passe avant lui : vu d'en haut,
 * ces marques transparaissent en filigrane à travers le sol au lieu d'être masquées par sa profondeur.
 */
const FLOOR_ORDER = -1;
const UNDER_ORDER = -3;
function SeeThroughFloor() {
  const scene = useThree((s) => s.scene);
  const box = useMemo(() => new THREE.Box3(), []);
  const last = useRef(-1);
  useFrame(({ clock }) => {
    // les royaumes apparaissent au fil des révélations : on reclasse deux fois par seconde
    if (clock.elapsedTime - last.current < 0.5) return;
    last.current = clock.elapsedTime;
    scene.traverse((o) => {
      const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (!mat || o.renderOrder === FLOOR_ORDER) return;
      const transparent = Array.isArray(mat) ? mat.some((m) => m.transparent) : mat.transparent;
      if (!transparent) return;
      const geometry = (o as THREE.Mesh).geometry;
      if (!geometry) return;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      if (!geometry.boundingBox) return;
      box.copy(geometry.boundingBox).applyMatrix4(o.matrixWorld);
      if (!box.isEmpty()) o.renderOrder = box.max.y < -0.35 ? UNDER_ORDER : o.renderOrder === UNDER_ORDER ? 0 : o.renderOrder;
    });
  });
  return null;
}

function Strata({ skin, overlay, focus }: { skin: Skin; overlay: RefObject<HTMLDivElement | null>; focus: Strate | null }) {
  const ink = skin === "diagramme" ? "#f4f1ea" : skin === "planetarium" ? "#9fb8ff" : "#d8c79c";
  const ring = (r: number, y: number, n = 220) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return [Math.sin(a) * r, y, Math.cos(a) * r] as [number, number, number];
    });
  // bandes : [strate, rayon intérieur, rayon extérieur]
  const bands: [Strate, number, number][] = [
    ["proche", 3, 9.5],
    ["horizon", 9.5, 15.2],
    ["lointaine", 15.8, 22],
  ];
  // gravure : chaque strate a sa teinte, plus chaude près de la Terre, plus froide vers le lointain
  const tint: Partial<Record<Strate, string>> = { proche: "#3d4a8a", horizon: "#2c3670", lointaine: "#1f2656" };
  const lit = (s: Strate) => focus === null || focus === s;
  const floor = skin === "diagramme" ? "#000000" : "#0a0c1f";
  const band = skin === "gravure" ? "#7f95ff" : ink;
  const soft = skin === "gravure";
  const FEATHER = 1.8;
  return (
    <group>
      {/* sol du disque : sépare le monde des vivants (dessus) de l'Underworld (dessous) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]} renderOrder={soft ? FLOOR_ORDER : -2}>
        <circleGeometry args={[soft ? 23.5 : 22.2, 160]} />
        <meshBasicMaterial
          depthWrite={!soft}
          color={floor}
          transparent={soft || focus === "sombre"}
          opacity={focus === "sombre" ? 0.35 : soft ? 0.76 : 1}
          alphaMap={soft ? fadeRing(0, 21.4, 2.1) : null}
          side={THREE.FrontSide}
        />
      </mesh>
      {bands.map(([id, r0, r1]) => (
        <group key={id}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.25, 0]}>
            {soft ? (
              <ringGeometry args={[id === "proche" ? 0 : r0 - FEATHER, r1 + FEATHER, 128, 1]} />
            ) : (
              <ringGeometry args={[r0, r1, 128, 1]} />
            )}
            {soft ? (
              <meshBasicMaterial
                color={tint[id]}
                alphaMap={fadeRing(id === "proche" ? 0 : r0, r1, FEATHER)}
                transparent
                opacity={focus === id ? 0.45 : lit(id) ? 0.2 : 0.07}
                depthWrite={false}
                side={THREE.FrontSide}
                toneMapped={false}
              />
            ) : (
              <meshBasicMaterial color={band} transparent opacity={focus === id ? 0.06 : lit(id) ? 0.025 : 0.008} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
            )}
          </mesh>
          <Line points={ring(r1, -0.24)} color={ink} lineWidth={0.8} transparent opacity={soft ? (focus === id ? 0.3 : 0.1) : lit(id) ? 0.35 : 0.12} />
          <Html portal={overlay as RefObject<HTMLElement>} position={[0, -0.25, (r0 + r1) / 2]} center zIndexRange={[5, 0]}>
            <span
              ref={(el) => {
                if (el) LABELS.set(`strate-${id}`, { el, world: new THREE.Vector3(0, -0.25, (r0 + r1) / 2), priority: focus === id ? 75 : lit(id) ? 30 : 10 });
                else LABELS.delete(`strate-${id}`);
              }}
              className={`strate-label${focus === id ? " is-focus" : ""}`}
              data-dim={lit(id) ? "0" : "1"}
            >
              {STRATES.find((s) => s.id === id)?.label}
            </span>
          </Html>
        </group>
      ))}
      {/* bord extérieur de l'Horizon, anneau d'or double */}
      <Line points={ring(15.5, -0.2)} color="#f0d98a" lineWidth={soft ? 1.4 : 2.2} transparent opacity={lit("horizon") ? (soft ? 0.55 : 0.9) : soft ? 0.2 : 0.35} />
      <Line points={ring(15.85, -0.2)} color="#f0d98a" lineWidth={0.8} transparent opacity={lit("horizon") ? (soft ? 0.3 : 0.5) : 0.2} />
      {/* lotus de la Penumbra autour de la Terre */}
      <Line points={ring(3, -0.24)} color={ink} lineWidth={1} transparent opacity={soft ? 0.25 : 0.45} />
      {/* axe du monde : du Haut-Umbra à la Sombre Contrée */}
      <Line points={[[0, -10.5, 0], [0, 10.5, 0]]} color={ink} lineWidth={1} dashed dashSize={0.3} gapSize={0.3} transparent opacity={0.35} />
      <Line points={ring(3.6, 8.5, 120)} color={ink} lineWidth={0.8} transparent opacity={lit("haut") ? 0.5 : 0.15} />
      <Line points={ring(5, -8.5, 120)} color="#a6a2b8" lineWidth={0.8} transparent opacity={lit("sombre") ? 0.5 : 0.15} />
    </group>
  );
}

/** Le Songe : un cercle à part, nommé seulement quand la table en a découvert un royaume. */
function Dreaming({ overlay, focus }: { overlay: RefObject<HTMLDivElement | null>; focus: Strate | null }) {
  const points = useMemo(() => Array.from({ length: 97 }, (_, i) => {
    const a = (i / 96) * Math.PI * 2;
    return [Math.sin(a) * 2.4, -0.9, Math.cos(a) * 2.4] as [number, number, number];
  }), []);
  const lit = focus === null || focus === "songe";
  return (
    <group position={SONGE}>
      <Line points={points} color="#d985d8" lineWidth={0.8} transparent opacity={lit ? 0.5 : 0.15} />
      <Html portal={overlay as RefObject<HTMLElement>} position={[0, -2, 0]} center zIndexRange={[5, 0]}>
        <span
          ref={(el) => {
            if (el) LABELS.set("strate-songe", { el, world: new THREE.Vector3(SONGE[0], SONGE[1] - 2, SONGE[2]), priority: focus === "songe" ? 75 : lit ? 58 : 10 });
            else LABELS.delete("strate-songe");
          }}
          className={`strate-label${focus === "songe" ? " is-focus" : ""}`}
          data-dim={lit ? "0" : "1"}
        >
          Le Songe
        </span>
      </Html>
    </group>
  );
}

/** Lignes de ley : un fil de lumière relie la Terre à chaque royaume révélé, parcouru d'étincelles. */
function LeyLines({ skin, unlocked }: { skin: Skin; unlocked: Set<string> }) {
  const targets = REALMS.filter((r) => r.id !== "earth" && !r.parent && isVisible(r, unlocked));
  return (
    <group>
      {targets.map((r) => (
        <LeyLine key={r.id} realm={r} skin={skin} />
      ))}
    </group>
  );
}

function LeyLine({ realm, skin }: { realm: Realm; skin: Skin }) {
  const curve = useMemo(() => {
    const end = new THREE.Vector3(...realm.pos);
    const mid = end.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 1.2 + end.length() * 0.06, 0));
    return new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 1.6, 0), mid, end);
  }, [realm.pos]);
  const pts = useMemo(() => curve.getPoints(48), [curve]);
  const spark = useRef<THREE.Group>(null);
  const phase = useMemo(() => seeded(realm.id + "ley")(), [realm.id]);
  useFrame(({ clock }) => {
    const t = (clock.elapsedTime * 0.09 + phase) % 1;
    spark.current?.position.copy(curve.getPointAt(t));
  });
  const color = skin === "diagramme" ? "#ffffff" : realm.accent;
  return (
    <group>
      <Line points={pts} color={color} lineWidth={1} transparent opacity={0.36} />
      <group ref={spark}>
        <Halo color={color} size={1.18} opacity={1} />
        <mesh><sphereGeometry args={[.044,8,6]} /><meshBasicMaterial color="#fff4dd" toneMapped={false}/></mesh>
      </group>
    </group>
  );
}
