import { useMemo, useRef } from "react";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { Line, Outlines } from "@react-three/drei";
import * as THREE from "three";
import type { Realm } from "../data/cosmology";
import { ChaliceGlow, LivingEarth, LivingWyrm, LivingIsland, LivingOrb, Maelstrom, ShroudVortex, WyrmAura } from "./livingModels";

/** Habillage visuel : chaque version de l'Atlas rend les mêmes formes autrement. */
export type Skin = "planetarium" | "rosace" | "carte" | "diagramme" | "gravure";

/** Habillages où les formes se lisent comme des tracés de lumière ou d'encre. */
export const isLineSkin = (s: Skin) => s === "planetarium" || s === "diagramme";
/** Habillages dessinés : silhouettes cernées d'un trait. */
const isInkSkin = (s: Skin) => isLineSkin(s);

const CREAM = "#f4f1ea";
const inkColor = (skin: Skin, accent: string) =>
  skin === "diagramme" ? CREAM : skin === "gravure" ? `#${new THREE.Color(accent).lerp(new THREE.Color(CREAM), 0.3).getHexString()}` : accent;

/** Aléa déterministe par royaume : la même île garde toujours la même silhouette. */
export function seeded(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Matériau selon l'habillage. */
export function useSkinMaterial(skin: Skin, color: string, accent: string, kind: "body" | "accent" = "body") {
  return useMemo(() => {
    const c = new THREE.Color(kind === "body" ? color : accent);
    if (skin === "carte") {
      return new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.85,
        metalness: 0.05,
        flatShading: true,
        emissive: kind === "accent" ? c.clone().multiplyScalar(0.25) : new THREE.Color(0),
      });
    }
    if (skin === "rosace") {
      const glass = new THREE.Color(accent);
      return new THREE.MeshStandardMaterial({
        color: kind === "body" ? glass.clone().multiplyScalar(0.35) : glass,
        emissive: glass.clone().multiplyScalar(kind === "body" ? 0.55 : 1.4),
        roughness: 0.3,
        metalness: 0,
        transparent: true,
        opacity: kind === "body" ? 0.86 : 0.95,
        flatShading: true,
      });
    }
    if (skin === "gravure") {
      // miniatures éclairées : roche mate, accents qui luisent doucement
      return new THREE.MeshStandardMaterial({
        color: kind === "body" ? new THREE.Color(color).lerp(new THREE.Color("#8a8aa0"), 0.25) : new THREE.Color(accent),
        emissive: kind === "accent" ? new THREE.Color(accent).multiplyScalar(0.45) : new THREE.Color(0),
        roughness: 0.75,
        metalness: 0.05,
        flatShading: true,
      });
    }
    // planétarium et diagramme : silhouette du fond, contours tracés
    return new THREE.MeshBasicMaterial({ color: new THREE.Color(skin === "diagramme" ? "#000000" : "#0b0d1e") });
  }, [skin, color, accent, kind]);
}

/** Arêtes vives tracées en lumière (versions au trait) : seulement les plis marqués. */
function Engraved({ geometry, color }: { geometry: THREE.BufferGeometry; color: string }) {
  const edges = useMemo(() => new THREE.EdgesGeometry(geometry, 40), [geometry]);
  return (
    <lineSegments geometry={edges}>
      <lineBasicMaterial color={color} transparent opacity={0.75} />
    </lineSegments>
  );
}

function Part({
  geometry,
  skin,
  realm,
  kind = "body",
  ...props
}: {
  geometry: THREE.BufferGeometry;
  skin: Skin;
  realm: Realm;
  kind?: "body" | "accent";
} & Omit<ThreeElements["group"], "children">) {
  const material = useSkinMaterial(skin, realm.color, realm.accent, kind);
  const ink = inkColor(skin, realm.accent);
  return (
    <group {...props}>
      <mesh geometry={geometry} material={material}>
        {isInkSkin(skin) && <Outlines thickness={0.018} color={ink} />}
      </mesh>
      {isLineSkin(skin) && <Engraved geometry={geometry} color={ink} />}
    </group>
  );
}

/** Contour irrégulier d'une île : le même pour le socle et le dessus, pour qu'ils se rejoignent. */
function rimNoise(rand: () => number) {
  const p = [rand() * 6.3, rand() * 6.3, rand() * 6.3];
  return (a: number) => 1 + 0.1 * Math.sin(3 * a + p[0]) + 0.06 * Math.sin(5 * a + p[1]) + 0.035 * Math.sin(11 * a + p[2]);
}

/** Socle d'île flottante : roche qui s'effile vers une pointe, strates et creux. */
export function islandGeometry(rand: () => number, radius = 1, depth = 1.35) {
  const rim = rimNoise(rand);
  const tipX = (rand() - 0.5) * 0.25;
  const tipZ = (rand() - 0.5) * 0.25;
  const g = new THREE.ConeGeometry(radius, depth, 32, 12, true);
  g.rotateX(Math.PI);
  g.translate(0, -depth / 2, 0);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const ph = rand() * 10;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const a = Math.atan2(z, x);
    const t = -y / depth; // 0 au bord, 1 à la pointe
    const strata = 1 + 0.07 * Math.sin(t * 22 + a * 2 + ph) * t;
    const bulge = 1 + 0.25 * Math.sin(t * Math.PI) * (1 - t);
    const k = rim(a) * strata * bulge;
    pos.setXYZ(i, x * k + tipX * t * t, y, z * k + tipZ * t * t);
  }
  g.computeVertexNormals();
  return { g, rim };
}

/** Dessus d'île : un sol en relief, collines douces, qui épouse le contour du socle. */
export function terrainGeometry(rand: () => number, rim: (a: number) => number, hills = 0.12) {
  const g = new THREE.RingGeometry(0.0001, 1, 32, 10);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const ph = [rand() * 6, rand() * 6];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const a = Math.atan2(z, x);
    const k = rim(a);
    const h = hills * (1 - r * r) * (0.6 + 0.4 * Math.sin(x * 4 + ph[0]) * Math.cos(z * 3.5 + ph[1]));
    pos.setXYZ(i, x * k, h, z * k);
  }
  g.computeVertexNormals();
  return g;
}

type Extra = { g: THREE.BufferGeometry; p: [number, number, number]; r?: [number, number, number]; accent?: boolean };

function treeParts(rand: () => number, x: number, z: number, out: Extra[]) {
  const h = 0.3 + rand() * 0.35;
  out.push({ g: new THREE.CylinderGeometry(0.025, 0.035, h * 0.45, 6), p: [x, h * 0.22, z] });
  if (rand() > 0.45) {
    // conifère : trois étages
    for (let k = 0; k < 3; k++) {
      const w = 0.17 - k * 0.04;
      out.push({ g: new THREE.ConeGeometry(w, h * 0.45, 9), p: [x, h * 0.4 + k * h * 0.2, z], accent: true });
    }
  } else {
    // feuillu : houppier arrondi
    const crown = new THREE.IcosahedronGeometry(0.15 + rand() * 0.06, 1);
    crown.scale(1, 0.85, 1);
    out.push({ g: crown, p: [x, h * 0.6, z], accent: true });
  }
}

function Island({ realm, skin }: { realm: Realm; skin: Skin }) {
  const parts = useMemo(() => {
    const rand = seeded(realm.id);
    const { g: base, rim } = islandGeometry(rand);
    const top = terrainGeometry(rand, rim, realm.shape === "lush" ? 0.16 : 0.08);
    const extras: Extra[] = [];
    const around = (n: number, r: number) =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + rand() * 0.8;
        const d = r * (0.25 + rand() * 0.75);
        return [Math.cos(a) * d, Math.sin(a) * d] as const;
      });

    // roches pendantes sous l'île
    for (let i = 0; i < 3; i++) {
      const a = rand() * Math.PI * 2;
      const d = 0.35 + rand() * 0.35;
      const l = 0.25 + rand() * 0.3;
      const st = new THREE.ConeGeometry(0.07 + rand() * 0.05, l, 7);
      st.rotateX(Math.PI);
      extras.push({ g: st, p: [Math.cos(a) * d, -0.45 - rand() * 0.25 - l / 2, Math.sin(a) * d] });
    }

    if (realm.shape === "lush") {
      for (const [x, z] of around(9, 0.78)) treeParts(rand, x, z, extras);
    }
    if (realm.shape === "ruins") {
      for (const [x, z] of around(6, 0.7)) {
        const h = 0.18 + rand() * 0.5;
        extras.push({ g: new THREE.CylinderGeometry(0.055, 0.065, h, 10), p: [x, h / 2 + 0.04, z] });
        if (rand() > 0.4) extras.push({ g: new THREE.BoxGeometry(0.16, 0.04, 0.16), p: [x, h + 0.06, z] });
      }
      const arch = new THREE.TorusGeometry(0.3, 0.05, 6, 16, Math.PI);
      extras.push({ g: arch, p: [0.1, 0.12, -0.1], r: [0, rand() * 3, 0], accent: true });
    }
    if (realm.shape === "crystal") {
      for (const [x, z] of around(7, 0.6)) {
        const h = 0.4 + rand() * 0.9;
        const prism = new THREE.CylinderGeometry(0.08, 0.1, h, 6);
        const tip = new THREE.ConeGeometry(0.08, 0.2, 6);
        const tilt: [number, number, number] = [(rand() - 0.5) * 0.5, rand() * 3, (rand() - 0.5) * 0.5];
        extras.push({ g: prism, p: [x, h / 2 + 0.05, z], r: tilt, accent: true });
        extras.push({ g: tip, p: [x + Math.sin(tilt[2]) * -h * 0.5, h + 0.12, z + Math.sin(tilt[0]) * h * 0.5], r: tilt, accent: true });
      }
    }
    if (realm.shape === "towers") {
      for (const [x, z] of around(7, 0.62)) {
        const h = 0.35 + rand() * 1.1;
        extras.push({ g: new THREE.BoxGeometry(0.17, h, 0.17), p: [x, h / 2 + 0.05, z] });
        extras.push({ g: new THREE.ConeGeometry(0.13, 0.18, 4), p: [x, h + 0.14, z], r: [0, Math.PI / 4, 0], accent: true });
      }
    }
    if (realm.shape === "fortress") {
      extras.push({ g: new THREE.BoxGeometry(0.66, 0.5, 0.66), p: [0, 0.3, 0] });
      extras.push({ g: new THREE.CylinderGeometry(0.16, 0.18, 0.95, 12), p: [0, 0.55, 0] });
      extras.push({ g: new THREE.ConeGeometry(0.24, 0.42, 12), p: [0, 1.23, 0], accent: true });
      for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]] as const) {
        extras.push({ g: new THREE.CylinderGeometry(0.1, 0.11, 0.7, 10), p: [x, 0.4, z] });
        extras.push({ g: new THREE.ConeGeometry(0.15, 0.3, 10), p: [x, 0.9, z], accent: true });
      }
    }
    if (realm.shape === "rock") {
      for (const [x, z] of around(5, 0.6)) {
        const r = new THREE.DodecahedronGeometry(0.14 + rand() * 0.18, 1);
        r.scale(1, 0.7 + rand() * 0.6, 1);
        extras.push({ g: r, p: [x, 0.1, z], r: [rand(), rand(), rand()], accent: rand() > 0.6 });
      }
    }
    return { base, top, extras };
  }, [realm]);

  return (
    <group>
      <Part geometry={parts.base} skin={skin} realm={realm} />
      <Part geometry={parts.top} skin={skin} realm={realm} kind={realm.shape === "lush" ? "accent" : "body"} />
      {parts.extras.map((e, i) => (
        <Part key={i} geometry={e.g} skin={skin} realm={realm} kind={e.accent ? "accent" : "body"} position={e.p} rotation={e.r ?? [0, 0, 0]} />
      ))}
    </group>
  );
}

/** Orbe de Sphère : une bulle de verre colorée, avec un liseré de lumière. */
/** Halo doux, fixe (pas de post-traitement, donc aucun clignotement). */
let haloTexture: THREE.Texture | null = null;
export function getHalo() {
  if (haloTexture) return haloTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,0.55)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.18)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  haloTexture = new THREE.CanvasTexture(c);
  return haloTexture;
}
export function Halo({ color, size = 3.2, opacity = 0.4 }: { color: string; size?: number; opacity?: number }) {
  return (
    <sprite scale={[size, size, 1]} renderOrder={-1}>
      <spriteMaterial map={getHalo()} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  );
}

const ringPoints = (r: number, n = 96) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [Math.cos(a) * r, 0, Math.sin(a) * r] as [number, number, number];
  });

/** Gravure : globe hachuré, équateur et méridiens gravés, liseré net, halo de sa Sphère. */
function EngravedOrb({ realm, skin, globe }: { realm: Realm; skin: Skin; globe?: boolean }) {
  const ink = inkColor(skin, realm.accent);
  const body = useSkinMaterial(skin, realm.color, realm.accent, "accent");
  const spin = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (spin.current) spin.current.rotation.y += dt * 0.12;
  });
  const isSaturn = realm.id === "saturn";
  const ring = useMemo(() => ringPoints(1.012), []);
  return (
    <group>
      <Halo color={realm.accent} size={globe ? 4.4 : 3.4} opacity={globe ? 0.5 : 0.38} />
      <mesh material={body}>
        <sphereGeometry args={[1, 64, 48]} />
      </mesh>
      <group rotation={[0.38, 0, 0.22]}>
        <group ref={spin}>
          <Line points={ring} color={ink} lineWidth={1.1} transparent opacity={0.85} />
          {(globe ? [0, 1, 2, 3, 4, 5] : [0, 1, 2]).map((k, _, all) => (
            <group key={k} rotation={[Math.PI / 2, (k / all.length) * Math.PI, 0]}>
              <Line points={ring} color={ink} lineWidth={0.7} transparent opacity={0.45} />
            </group>
          ))}
          {globe && [-0.5, 0.5].map((y) => (
            <group key={y} position={[0, y, 0]} scale={Math.sqrt(1 - y * y)}>
              <Line points={ring} color={ink} lineWidth={0.7} transparent opacity={0.45} />
            </group>
          ))}
        </group>
      </group>
      {isSaturn && (
        <group rotation={[1.25, 0.3, 0]}>
          {[1.4, 1.55, 1.75].map((r, i) => (
            <group key={r} rotation={[-Math.PI / 2, 0, 0]}>
              <Line points={ringPoints(r)} color={ink} lineWidth={i === 1 ? 1.6 : 0.8} transparent opacity={0.8} />
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

function Orb({ realm, skin }: { realm: Realm; skin: Skin }) {
  if (skin === "gravure") return <EngravedOrb realm={realm} skin={skin} />;
  return <GlassOrb realm={realm} skin={skin} />;
}

function GlassOrb({ realm, skin }: { realm: Realm; skin: Skin }) {
  const rim = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(inkColor(skin, realm.accent)) }, uPower: { value: skin === "carte" ? 2.2 : 1.6 } },
        vertexShader: /* glsl */ `
          varying vec3 vN; varying vec3 vV;
          void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor; uniform float uPower; varying vec3 vN; varying vec3 vV;
          void main(){ float f = pow(1.0 - max(dot(vN, vV), 0.0), uPower); gl_FragColor = vec4(uColor * (0.25 + 1.6*f), 0.15 + 0.85*f); }`,
        transparent: true,
        depthWrite: false,
        blending: skin === "carte" ? THREE.NormalBlending : THREE.AdditiveBlending,
      }),
    [realm.accent, skin],
  );
  const core = useSkinMaterial(skin, realm.color, realm.accent, "body");
  const isSaturn = realm.id === "saturn";
  return (
    <group>
      {!isLineSkin(skin) && (
        <mesh material={core} scale={0.82}>
          <icosahedronGeometry args={[1, 3]} />
        </mesh>
      )}
      <mesh material={rim}>
        <sphereGeometry args={[1, 48, 32]} />
      </mesh>
      {isSaturn && (
        <mesh rotation={[1.25, 0.3, 0]}>
          <torusGeometry args={[1.45, 0.025, 6, 96]} />
          <meshBasicMaterial color={skin === "diagramme" ? "#f4f1ea" : realm.accent} transparent opacity={0.8} />
        </mesh>
      )}
    </group>
  );
}

/** Terre et Penumbra : un globe posé dans un disque de terres reflétées. */
function Earth({ realm, skin }: { realm: Realm; skin: Skin }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.08;
  });
  const disk = useMemo(() => {
    const g = new THREE.RingGeometry(1.15, 2.1, 48, 2);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  return (
    <group>
      <group ref={ref}>
        {skin === "gravure" ? (
          <EngravedOrb realm={{ ...realm, accent: "#9fe3ff" }} skin={skin} globe />
        ) : (
          <Orb realm={{ ...realm, accent: "#9fe3ff" }} skin={skin} />
        )}
        {!isLineSkin(skin) && skin !== "gravure" && (
          <mesh scale={0.84}>
            <icosahedronGeometry args={[1, 4]} />
            <meshStandardMaterial color="#2f7f8f" emissive={skin === "rosace" ? "#2a8f9f" : "#0a2a30"} roughness={0.6} flatShading />
          </mesh>
        )}
      </group>
      <Part geometry={disk} skin={skin} realm={realm} kind="accent" scale={[1, 1, 0.45]} />
    </group>
  );
}

/** Calice du Haut-Umbra : trois paliers (Near, Far et Deep Dreaming) sur une tige. */
function Chalice({ realm, skin }: { realm: Realm; skin: Skin }) {
  const geo = useMemo(() => {
    const pts = [
      [0.12, 0], [0.18, 0.4], [0.5, 0.75], [0.6, 0.9], [0.25, 1.05], [0.2, 1.6], [0.35, 1.9],
      [1.1, 2.3], [1.2, 2.45], [0.4, 2.6], [0.3, 3.4], [0.5, 3.9], [1.45, 4.7], [1.6, 5.05],
      [1.5, 5.15], [0.9, 4.9], [0.01, 4.85],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const g = new THREE.LatheGeometry(pts, 40);
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group>
      <Part geometry={geo} skin={skin} realm={realm} kind={skin === "rosace" ? "accent" : "body"} />
    </group>
  );
}

/** Underworld : une coupe sombre retournée, au bord déchiqueté. */
function Bowl({ realm, skin }: { realm: Realm; skin: Skin }) {
  const geo = useMemo(() => islandGeometry(seeded(realm.id), 1.1, 0.7).g, [realm.id]);
  const top = useMemo(() => new THREE.CylinderGeometry(1.12, 1.08, 0.12, 9), []);
  return (
    <group>
      <Part geometry={geo} skin={skin} realm={realm} />
      <Part geometry={top} skin={skin} realm={realm} kind="accent" />
    </group>
  );
}

/** Royaumes Sombres : un nuage d'orage où frappent des éclairs. */
function Storm({ realm, skin }: { realm: Realm; skin: Skin }) {
  const puffs = useMemo(() => {
    const rand = seeded(realm.id);
    return Array.from({ length: 14 }, () => ({
      p: [(rand() - 0.5) * 2.4, (rand() - 0.5) * 0.8, (rand() - 0.5) * 0.8] as [number, number, number],
      s: 0.35 + rand() * 0.45,
    }));
  }, [realm.id]);
  const bolts = useMemo(() => {
    const rand = seeded(realm.id + "b");
    const pts: number[] = [];
    for (let b = 0; b < 5; b++) {
      let x = (rand() - 0.5) * 2;
      let y = 0.3;
      for (let k = 0; k < 5; k++) {
        const nx = x + (rand() - 0.5) * 0.35;
        const ny = y - 0.22;
        pts.push(x, y, 0.55, nx, ny, 0.55);
        x = nx;
        y = ny;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [realm.id]);
  const boltMat = useRef<THREE.LineBasicMaterial>(null);
  useFrame(({ clock }) => {
    // lueur lente et douce, jamais de flash (pas plus d'une pulsation toutes les 4 s)
    if (boltMat.current) boltMat.current.opacity = 0.45 + 0.3 * Math.sin(clock.elapsedTime * 1.5);
  });
  const cloud = useSkinMaterial(skin, realm.color, skin === "gravure" ? "#8f8aae" : realm.accent, "body");
  return (
    <group scale={skin === "gravure" ? 0.6 : 1}>
      {skin === "gravure" && <Halo color={realm.accent} size={5} opacity={0.22} />}
      {puffs.map((p, i) => (
        <mesh key={i} position={p.p} scale={p.s} material={cloud}>
          <icosahedronGeometry args={[1, 1]} />
        </mesh>
      ))}
      <lineSegments geometry={bolts}>
        <lineBasicMaterial ref={boltMat} color={realm.accent} transparent />
      </lineSegments>
    </group>
  );
}

/** Labyrinthe : des murs concentriques interrompus, vus de biais. */
function Maze({ realm, skin }: { realm: Realm; skin: Skin }) {
  const walls = useMemo(() => {
    const rand = seeded(realm.id);
    const out: { g: THREE.BufferGeometry; p: [number, number, number] }[] = [];
    for (let i = -3; i <= 3; i++) {
      for (let j = -3; j <= 3; j++) {
        if (rand() > 0.55) continue;
        const horiz = rand() > 0.5;
        out.push({ g: new THREE.BoxGeometry(horiz ? 0.3 : 0.05, 0.14, horiz ? 0.05 : 0.3), p: [i * 0.15, 0.07, j * 0.15] });
      }
    }
    return out;
  }, [realm.id]);
  const floor = useMemo(() => new THREE.BoxGeometry(1.15, 0.06, 1.15), []);
  return (
    <group rotation={[0.5, 0.6, 0]}>
      <Part geometry={floor} skin={skin} realm={realm} />
      {walls.map((w, i) => (
        <Part key={i} geometry={w.g} skin={skin} realm={realm} kind="accent" position={w.p} />
      ))}
    </group>
  );
}

/** Oblivion : une tache d'encre qui ronge le bord de la carte. */
function Ink({ realm, skin }: { realm: Realm; skin: Skin }) {
  const geo = useMemo(() => {
    const rand = seeded(realm.id);
    const shape = new THREE.Shape();
    const n = 64;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = 1 + (rand() - 0.5) * 0.25 + (i % 9 === 0 ? 0.5 + rand() * 0.4 : 0);
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    return new THREE.ShapeGeometry(shape);
  }, [realm.id]);
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial color={isLineSkin(skin) ? "#000000" : "#040306"} />
    </mesh>
  );
}

/** Horizon : la grande ellipse qui borne l'Umbra proche. */
export function HorizonRing({ realm, skin }: { realm: Realm; skin: Skin }) {
  const geo = useMemo(() => {
    const curve = new THREE.EllipseCurve(0, 0, realm.size, realm.size * 1.12, 0, Math.PI * 2);
    return new THREE.BufferGeometry().setFromPoints(curve.getPoints(240));
  }, [realm.size]);
  return (
    <lineLoop geometry={geo}>
      <lineDashedMaterial
        color={skin === "diagramme" ? "#f4f1ea" : realm.accent}
        transparent
        opacity={skin === "carte" ? 0.55 : 0.75}
        dashSize={0.35}
        gapSize={skin === "rosace" ? 0.001 : 0.2}
      />
    </lineLoop>
  );
}

/** Defiler Wyrm : un serpent qui ondule autour de lui-même. */
function Serpent({ realm, skin }: { realm: Realm; skin: Skin }) {
  const geo = useMemo(() => {
    const pts = Array.from({ length: 40 }, (_, i) => {
      const t = i / 39;
      const a = t * Math.PI * 3.2;
      const r = 1.1 - t * 0.5;
      return new THREE.Vector3(Math.cos(a) * r, Math.sin(t * Math.PI * 4) * 0.35 + t * 0.8 - 0.4, Math.sin(a) * r);
    });
    const curve = new THREE.CatmullRomCurve3(pts);
    const g = new THREE.TubeGeometry(curve, 160, 0.17, 12, false);
    // le corps s'affine vers la queue
    const pos = g.attributes.position as THREE.BufferAttribute;
    const ring = 13;
    for (let i = 0; i < pos.count; i++) {
      const seg = Math.floor(i / ring) / 160;
      const c = curve.getPointAt(Math.min(1, seg));
      const k = 0.25 + 0.75 * (1 - seg);
      pos.setXYZ(i, c.x + (pos.getX(i) - c.x) * k, c.y + (pos.getY(i) - c.y) * k, c.z + (pos.getZ(i) - c.z) * k);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.25;
  });
  return (
    <group ref={ref}>
      <Part geometry={geo} skin={skin} realm={realm} kind="accent" />
    </group>
  );
}

export function RealmModel({ realm, skin }: { realm: Realm; skin: Skin }) {
  if (skin === "gravure") {
    switch (realm.shape) {
      case "earth":
        return <LivingEarth realm={realm} />;
      case "orb":
        return <LivingOrb realm={realm} />;
      case "storm":
        return <Maelstrom realm={realm} />;
      case "rock":
      case "lush":
      case "ruins":
      case "fortress":
      case "crystal":
      case "towers":
        return <LivingIsland realm={realm} />;
      case "chalice":
        return (
          <group>
            <Chalice realm={realm} skin={skin} />
            <ChaliceGlow realm={realm} />
          </group>
        );
      case "bowl":
        return (
          <group>
            <Bowl realm={realm} skin={skin} />
            <ShroudVortex realm={realm} />
          </group>
        );
      case "serpent":
        return (
          <group>
            <LivingWyrm realm={realm} />
            <WyrmAura realm={realm} />
          </group>
        );
    }
  }
  switch (realm.shape) {
    case "serpent":
      return <Serpent realm={realm} skin={skin} />;
    case "earth":
      return <Earth realm={realm} skin={skin} />;
    case "orb":
      return <Orb realm={realm} skin={skin} />;
    case "chalice":
      return <Chalice realm={realm} skin={skin} />;
    case "bowl":
      return <Bowl realm={realm} skin={skin} />;
    case "storm":
      return <Storm realm={realm} skin={skin} />;
    case "maze":
      return <Maze realm={realm} skin={skin} />;
    case "ink":
      return <Ink realm={realm} skin={skin} />;
    case "horizon":
      return <HorizonRing realm={realm} skin={skin} />;
    default:
      return <Island realm={realm} skin={skin} />;
  }
}
