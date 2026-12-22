import { IslandDetails } from "./IslandDetails";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Sparkles, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { mergeByMaterial } from "./mergeProps";
import type { Realm } from "../data/cosmology";
import { Halo, getHalo, islandGeometry, seeded, terrainGeometry } from "./realmModels";

/**
 * Royaumes « vivants » de la Gravure céleste : miniatures éclairées et colorées,
 * végétation Quaternius (CC0), effets tirés du lore. Le cadre gravé reste autour.
 */

const NATURE_URL = `${import.meta.env.BASE_URL}models/nature.glb`;
const PROPS_URL = `${import.meta.env.BASE_URL}models/props.glb`;


type Prop =
  // nature (Stylized Nature MegaKit)
  | "CommonTree_1" | "CommonTree_3" | "Pine_1" | "Pine_3" | "DeadTree_1" | "DeadTree_3"
  | "TwistedTree_1" | "TwistedTree_3" | "Rock_Medium_1" | "Rock_Medium_2" | "Mushroom_Common"
  | "Bush_Common_Flowers" | "Fern_1" | "Flower_3_Group" | "Grass_Common_Tall"
  // objets (Fantasy Props MegaKit)
  | "Chalice" | "Banner_1" | "Torch_Metal" | "WeaponStand" | "Shield_Wooden" | "Sword_Bronze" | "Chest_Armature"
  | "Coin_Pile" | "Vase_Rubble_Medium" | "Anvil" | "Cauldron" | "Chain_Coil" | "CandleStick_Triple" | "Crate_Metal"
  // architecture (Medieval Village MegaKit)
  | "Wall_Arch" | "Wall_UnevenBrick_Straight" | "Prop_MetalFence_Ornament" | "Prop_Brick1" | "Stairs_Exterior_Straight";


function useProps() {
  const nature = useGLTF(NATURE_URL);
  const objects = useGLTF(PROPS_URL);
  return useMemo(() => {
    const map = new Map<string, THREE.Object3D>();
    for (const scene of [...nature.scenes, ...objects.scenes])
      scene.traverse((o) => {
        // feuillages en plans simples : visibles des deux côtés, sinon ils paraissent noirs vus d'en haut
        if ((o as THREE.Mesh).isMesh) {
          const mats = ([] as THREE.Material[]).concat((o as THREE.Mesh).material);
          for (const m of mats) m.side = THREE.DoubleSide;
        }
        if (o.name && !map.has(o.name)) map.set(o.name, o);
      });
    return map;
  }, [nature, objects]);
}

/** Recette de chaque île : sa végétation et ses effets, d'après la carte et le lore. */
interface Recipe {
  ground: string;
  rock: string;
  props: [Prop, number, number][]; // modèle, nombre, taille relative
  fireflies?: string;
  waterfall?: string;
  glowCrack?: string;
  crystals?: string;
  ruins?: boolean;
  /** Pyramide à degrés d'obsidienne (Royaume Sombre d'Obsidienne) : couleur de ses joints lumineux. */
  pyramid?: string;
  /** Éclats flottants qui tournent à l'envers (Paradoxe). */
  shards?: string;
  /** Donjon médiéval (murs à fenêtres + toit conique) : couleur de ses fenêtres. */
  keep?: string;
  towers?: string;
  fortress?: string;
}

const RECIPES: Record<string, Recipe> = {
  // Umbra proche
  ete: { ground: "#9fbf5a", rock: "#8a7a5a", props: [["Bush_Common_Flowers", 5, 0.32], ["Flower_3_Group", 6, 0.22], ["CommonTree_1", 2, 0.55]], fireflies: "#ffe9a0", waterfall: "#bfe8ff" },
  pangaea: { ground: "#4f8a3a", rock: "#6a5a44", props: [["CommonTree_3", 4, 0.7], ["Fern_1", 6, 0.35], ["TwistedTree_1", 1, 0.75]], fireflies: "#c8ff9a", waterfall: "#a8e0ff" },
  wolfshome: { ground: "#5a7a4a", rock: "#5c5248", props: [["Pine_1", 4, 0.75], ["Pine_3", 3, 0.6], ["Rock_Medium_1", 2, 0.3]] },
  erebus: { ground: "#4a4656", rock: "#2c2a33", props: [["DeadTree_1", 3, 0.9], ["DeadTree_3", 2, 1.1], ["Rock_Medium_2", 2, 0.35]], fireflies: "#9aa0ff", glowCrack: "#7a80ff" },
  legendaire: { ground: "#587845", rock: "#6a6250", props: [["TwistedTree_3", 1, 0.65], ["Vase_Rubble_Medium", 2, 0.12], ["Chest_Armature", 1, 0.1], ["Coin_Pile", 2, 0.06], ["Grass_Common_Tall", 4, 0.12], ["Fern_1", 3, 0.14]], fireflies: "#d8ffb0" },
  flux: { ground: "#5a4a7a", rock: "#3a2a4a", props: [["Mushroom_Common", 6, 0.3], ["Rock_Medium_2", 2, 0.3]], crystals: "#c08af0", glowCrack: "#c08af0" },
  battleground: { ground: "#6a5040", rock: "#5a3a3a", props: [["Banner_1", 3, 0.75], ["WeaponStand", 2, 0.32], ["Shield_Wooden", 3, 0.2], ["Sword_Bronze", 4, 0.28], ["Torch_Metal", 3, 0.38], ["DeadTree_1", 1, 0.6]], glowCrack: "#ff7050" },
  abyss: { ground: "#2a2220", rock: "#26201e", props: [["Rock_Medium_1", 4, 0.4], ["Rock_Medium_2", 3, 0.35]], glowCrack: "#ff5a2a" },
  atrocity: { ground: "#4a2a2a", rock: "#3a2424", props: [["DeadTree_3", 2, 0.55]], crystals: "#ff3050", glowCrack: "#d6304a" },
  aetherial: { ground: "#8ab0c8", rock: "#4a5a6a", props: [["Grass_Common_Tall", 5, 0.2]], crystals: "#8fd6ff", fireflies: "#c8f0ff" },
  scar: { ground: "#4a3a32", rock: "#3a2c2c", props: [["Rock_Medium_1", 3, 0.35], ["DeadTree_1", 1, 0.45]], towers: "#ff8a4a", glowCrack: "#ff8a4a" },
  cyberrealm: { ground: "#2a3a4a", rock: "#1c2a3a", props: [], towers: "#4fd6ff" },
  autochthonia: { ground: "#4a4440", rock: "#3a3a3a", props: [["Anvil", 2, 0.12], ["Cauldron", 1, 0.16], ["Chain_Coil", 2, 0.08], ["Crate_Metal", 3, 0.12]], fortress: "#e08a3a", towers: "#e08a3a" },
  // Haut-Umbra
  vulgate: { ground: "#9cc8c2", rock: "#5f9f9a", props: [["Wall_Arch", 2, 0.4], ["Stairs_Exterior_Straight", 1, 0.2], ["CandleStick_Triple", 2, 0.14]], fireflies: "#dff4ef" },
  spires: { ground: "#5a9a94", rock: "#2f7a76", props: [["Stairs_Exterior_Straight", 2, 0.18]], towers: "#ffe9a0", fireflies: "#ffe9a0" },
  epiphamies: { ground: "#3a8a86", rock: "#1f6b63", props: [], crystals: "#fff2c8", shards: "#f0d98a", fireflies: "#ffffff" },
  // Le Songe
  nearDreaming: { ground: "#8fd0c8", rock: "#6fbdb8", props: [["Flower_3_Group", 4, 0.25], ["Bush_Common_Flowers", 2, 0.3]], fireflies: "#dff4ef" },
  farDreaming: { ground: "#5aa08a", rock: "#2f7a76", props: [["CommonTree_1", 3, 0.5], ["Fern_1", 3, 0.3]], fireflies: "#ffe9a0", waterfall: "#dff4ef" },
  deepDreaming: { ground: "#3a8a7a", rock: "#1f6b63", props: [], crystals: "#f0d98a", fireflies: "#f0d98a" },
  // Royaumes Sombres
  labyrinthe: { ground: "#4a4a42", rock: "#3a3a34", props: [["Wall_UnevenBrick_Straight", 7, 0.26], ["Torch_Metal", 3, 0.22]], glowCrack: "#7bbf7b" },
  stygie: { ground: "#3a3a3e", rock: "#2e2e2e", props: [["Prop_MetalFence_Ornament", 5, 0.2], ["Torch_Metal", 3, 0.26], ["Chain_Coil", 2, 0.08]], fortress: "#a0a0b8", keep: "#9fb0ff" },
  jade: { ground: "#2f7a5f", rock: "#1f5c47", props: [["Pine_3", 2, 0.45], ["Banner_1", 2, 0.4], ["Stairs_Exterior_Straight", 1, 0.2]], keep: "#6fe3b8" },
  obsidienne: { ground: "#1a1820", rock: "#0d0d10", props: [["Torch_Metal", 4, 0.22]], pyramid: "#a27bff" },
  ivoire: { ground: "#d8cdb0", rock: "#b8ad90", props: [["TwistedTree_1", 1, 0.55], ["Wall_Arch", 2, 0.4], ["CandleStick_Triple", 3, 0.16]], keep: "#fff2c8" },
  argile: { ground: "#a07a52", rock: "#8a6a4a", props: [["Rock_Medium_2", 3, 0.35], ["Wall_UnevenBrick_Straight", 3, 0.24], ["Vase_Rubble_Medium", 3, 0.14], ["Prop_Brick1", 4, 0.05]] },
  paradoxe: { ground: "#3a2a5a", rock: "#2c1a4a", props: [["Stairs_Exterior_Straight", 2, 0.2], ["Wall_Arch", 1, 0.35]], shards: "#c99bff", glowCrack: "#b87fe0" },
  // Horizon
  horizon: { ground: "#c8b878", rock: "#7a6a2c", props: [["Banner_1", 3, 0.5], ["Wall_Arch", 1, 0.45], ["Torch_Metal", 2, 0.26], ["CommonTree_1", 2, 0.4]], keep: "#ffe8a0", fireflies: "#ffe8a0" },
  // Deep Umbra
  malfeas: { ground: "#3a0a0a", rock: "#2a0a0a", props: [["DeadTree_3", 3, 0.6], ["Chain_Coil", 3, 0.1], ["Cauldron", 1, 0.18]], fortress: "#ff3040", glowCrack: "#ff3040" },
  beastofwar: { ground: "#4a2a1a", rock: "#3a1a1a", props: [["Rock_Medium_1", 4, 0.45]], glowCrack: "#ff7040" },
  eaterofsouls: { ground: "#141420", rock: "#0a0a0f", props: [], crystals: "#e8e8f0", fireflies: "#ffffff" },
};

const DEFAULT_RECIPE: Recipe = { ground: "#6a7a5a", rock: "#5a5048", props: [["Rock_Medium_1", 2, 0.3]] };

function stdMat(color: string, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, flatShading: true, ...opts });
}
/** Matériau lumineux : couleur au-delà de 1, non tonemappé, pour que la lueur ressorte. */
function glowMat(color: string, strength = 2.2) {
  const c = new THREE.Color(color).multiplyScalar(strength);
  return new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
}

/* ------------------------------------------------------------------ îles */

export function LivingIsland({ realm }: { realm: Realm }) {
  const props = useProps();
  const recipe = RECIPES[realm.id] ?? DEFAULT_RECIPE;
  const built = useMemo(() => {
    const rand = seeded(realm.id);
    const { g: base, rim } = islandGeometry(rand);
    const top = terrainGeometry(rand, rim, 0.12);
    const colors = new Float32Array(top.attributes.position.count * 3);
    const stone = new THREE.Color(recipe.rock);
    for (let i=0; i<colors.length/3; i++) {
      const x = top.attributes.position.getX(i), z = top.attributes.position.getZ(i);
      const edge = Math.pow(Math.hypot(x,z) / rim(Math.atan2(z,x)), 5);
      const shade = .92 + .16 * Math.sin(x*11+z*2)*Math.cos(8*z);
      new THREE.Color(recipe.ground).lerp(stone, .63*edge).multiplyScalar(shade).toArray(colors,i*3);
    }
    top.setAttribute("color",new THREE.BufferAttribute(colors,3));
    const spots = (n: number, r: number) =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + rand() * 0.9;
        const d = r * (0.2 + rand() * 0.8);
        return [Math.cos(a) * d, Math.sin(a) * d, rand() * Math.PI * 2] as const;
      });
    const placed: THREE.Object3D[] = [];
    for (const [name, n, size] of recipe.props) {
      const src = props.get(name);
      if (!src) continue;
      for (const [x, z, ry] of spots(n, 0.72)) {
        const obj = src.clone();
        obj.position.set(0, 0, 0);
        obj.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(obj);
        const c = b.getCenter(new THREE.Vector3());
        obj.position.set(-c.x, -b.min.y, -c.z); // posé au sol, centré
        const px = realm.id === "legendaire" && Math.abs(x) < .33 ? (x < 0 ? -.38 : .38) : x;
        const spot = new THREE.Group();
        spot.position.set(px, 0.055, z);
        spot.scale.setScalar((size / Math.max(b.max.y - b.min.y, 0.001)) * (0.8 + rand() * 0.4));
        spot.rotation.y = ry;
        spot.add(obj);
        placed.push(spot);
      }
    }
    const crystals = recipe.crystals
      ? spots(6, 0.55).map(([x, z, ry]) => ({ p: [x, 0.05, z] as [number, number, number], h: 0.35 + rand() * 0.8, tilt: (rand() - 0.5) * 0.6, ry }))
      : [];
    const columns = recipe.ruins ? spots(6, 0.7).map(([x, z]) => ({ p: [x, 0, z] as [number, number, number], h: 0.15 + rand() * 0.45 })) : [];
    const towers = recipe.towers ? spots(recipe.fortress ? 4 : 6, 0.62).map(([x, z]) => ({ p: [x, 0, z] as [number, number, number], h: 0.35 + rand() * 1 })) : [];
    return { base, top, rim, scenery: mergeByMaterial(placed), crystals, columns, towers };
  }, [realm.id, props, recipe]);

  useEffect(() => () => built.scenery.forEach((m) => m.geometry.dispose()), [built]);

  const rockM = useMemo(() => stdMat(recipe.rock), [recipe.rock]);
  const groundM = useMemo(() => stdMat("#ffffff", { flatShading: false, vertexColors: true }), []);
  const stoneM = useMemo(() => stdMat("#c9c0a8"), []);

  return (
    <group>
      <mesh geometry={built.base} material={rockM} />
      <group position-y={-.89}><Halo color={realm.accent} size={2.2} opacity={.46} /></group>
      <mesh geometry={built.top} material={groundM} />
      <IslandDetails id={realm.id} rim={built.rim} rock={recipe.rock} ground={recipe.ground}/>
      {built.scenery.map((m, i) => <mesh key={i} geometry={m.geometry} material={m.material} />)}
      {built.crystals.map((c, i) => (
        <group key={i} position={c.p} rotation={[c.tilt, c.ry, c.tilt * 0.5]}>
          <group position-y={c.h}><Halo color={recipe.crystals!} size={.74} opacity={.95}/></group>
          <mesh position={[0, c.h / 2, 0]} material={glowMat(recipe.crystals!, 1.6)}>
            <cylinderGeometry args={[0.05, 0.08, c.h, 6]} />
          </mesh>
          <mesh position={[0, c.h + 0.07, 0]} material={glowMat(recipe.crystals!, 2.4)}>
            <coneGeometry args={[0.05, 0.14, 6]} />
          </mesh>
        </group>
      ))}
      {built.columns.map((c, i) => (
        <mesh key={i} position={[c.p[0], c.h / 2 + 0.04, c.p[2]]} material={stoneM}>
          <cylinderGeometry args={[0.045, 0.055, c.h, 8]} />
        </mesh>
      ))}
      {built.towers.map((t, i) => (
        <group key={i} position={t.p}>
          <mesh position={[0, t.h / 2 + 0.04, 0]} material={rockM}>
            <boxGeometry args={[0.15, t.h, 0.15]} />
          </mesh>
          <group position-y={t.h + .27}><Halo color={recipe.towers!} size={.6} opacity={.65}/></group>
          {/* fenêtres allumées */}
          <mesh position={[0, t.h * 0.7, 0.076]} material={glowMat(recipe.towers!, 2)}>
            <planeGeometry args={[0.05, t.h * 0.35]} />
          </mesh>
          <mesh position={[0, t.h + 0.12, 0]} rotation={[0, Math.PI / 4, 0]} material={stdMat(recipe.towers!)}>
            <coneGeometry args={[0.12, 0.18, 4]} />
          </mesh>
        </group>
      ))}
      {recipe.fortress && <Fortress color={recipe.fortress} rock={rockM} />}
      {recipe.keep && <Keep props={props} windows={recipe.keep} />}
      {recipe.pyramid && <StepPyramid glow={recipe.pyramid} />}
      {recipe.shards && <Shards id={realm.id} color={recipe.shards} />}
      {recipe.glowCrack && <GlowCrack id={realm.id} color={recipe.glowCrack} />}
      {recipe.waterfall && <Waterfall id={realm.id} color={recipe.waterfall} />}
      {recipe.fireflies && <Sparkles count={14} scale={[1.8, 1.1, 1.8]} position={[0, 0.55, 0]} size={2.4} speed={0.35} color={recipe.fireflies} />}
    </group>
  );
}

function Fortress({ color, rock }: { color: string; rock: THREE.Material }) {
  const glow = useMemo(() => glowMat(color, 2), [color]);
  return (
    <group>
      <mesh position={[0, 0.3, 0]} material={rock}>
        <boxGeometry args={[0.62, 0.5, 0.62]} />
      </mesh>
      <mesh position={[0, 0.7, 0]} material={rock}>
        <cylinderGeometry args={[0.15, 0.18, 0.9, 10]} />
      </mesh>
      <mesh position={[0, 1.3, 0]} material={glow}>
        <coneGeometry args={[0.2, 0.36, 10]} />
      </mesh>
      {[[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.38, 0]} material={rock}>
            <cylinderGeometry args={[0.09, 0.1, 0.7, 10]} />
          </mesh>
          <mesh position={[0, 0.85, 0]} material={glow}>
            <coneGeometry args={[0.13, 0.24, 10]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Fissure de lumière qui pulse lentement sur le sol (Abysse, Cicatrice, Malfeas…). */
function GlowCrack({ id, color }: { id: string; color: string }) {
  const geo = useMemo(() => {
    const rand = seeded(id + "crack");
    const pts: THREE.Vector3[] = [];
    let x = -0.7, z = (rand() - 0.5) * 0.4;
    for (let i = 0; i < 12; i++) {
      pts.push(new THREE.Vector3(x, 0.14, z));
      x += 0.13;
      z += (rand() - 0.5) * 0.22;
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.028, 5, false);
  }, [id]);
  const mat = useMemo(() => glowMat(color, 2.4), [color]);
  const base = useMemo(() => new THREE.Color(color).multiplyScalar(2.4), [color]);
  const phase = useMemo(() => seeded(id)() * 6, [id]);
  useFrame(({ clock }) => {
    mat.color.copy(base).multiplyScalar(0.7 + 0.3 * Math.sin(clock.elapsedTime * 1.2 + phase));
  });
  return <mesh geometry={geo} material={mat} />;
}

/** Cascade qui tombe du bord de l'île et se perd dans le vide. */
function Waterfall({ id, color }: { id: string; color: string }) {
  const count = 70;
  const ref = useRef<THREE.Points>(null);
  const { geo, seeds, edge } = useMemo(() => {
    const rand = seeded(id + "water");
    const a = rand() * Math.PI * 2;
    const edge = new THREE.Vector3(Math.cos(a) * 0.92, 0.08, Math.sin(a) * 0.92);
    const seeds = Array.from({ length: count }, () => ({ t: rand(), dx: (rand() - 0.5) * 0.12, dz: (rand() - 0.5) * 0.12 }));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
    return { geo, seeds, edge };
  }, [id]);
  useFrame((_, dt) => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      s.t = (s.t + dt * 0.35) % 1;
      const fall = s.t * s.t * 2.2;
      pos.setXYZ(i, edge.x * (1 + s.t * 0.15) + s.dx, edge.y - fall, edge.z * (1 + s.t * 0.15) + s.dz);
    }
    pos.needsUpdate = true;
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial map={getHalo()} color={color} size={0.079} transparent opacity={0.75} depthWrite={false} />
    </points>
  );
}

/* ------------------------------------------------------------------ orbes des Sphères */

/** Orbe de Sphère : une surface qui coule (bandes de bruit), une atmosphère, un halo. */
export function LivingOrb({ realm }: { realm: Realm }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color(realm.accent) },
          uDeep: { value: new THREE.Color(realm.accent).multiplyScalar(0.25) },
          uSeed: { value: seeded(realm.id)() * 10 },
          earth: { value: realm.id === "earth-globe" },
          rocky: { value: ["moon", "mercury", "mars", "pluto"].includes(realm.id) },
        },
        vertexShader: /* glsl */ `
          varying vec3 vN; varying vec3 vP; varying vec3 vV;
          void main(){
            vP = position;
            vec4 w = modelMatrix * vec4(position,1.0);
            vN = normalize(mat3(modelMatrix) * normal);
            vV = normalize(cameraPosition - w.xyz);
            gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uTime; uniform vec3 uColor; uniform vec3 uDeep; uniform float uSeed; uniform bool earth; uniform bool rocky;
          varying vec3 vN; varying vec3 vP; varying vec3 vV;
          float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
          float n(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
            return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                       mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
          float fbm(vec3 p){ float v=0.0,a=0.5; for(int i=0;i<5;i++){ v+=a*n(p); p*=2.1; a*=0.5;} return v; }
          void main(){
            vec3 N=normalize(vN), V=normalize(vV);
            vec3 sun=normalize(vec3(-.72,.45,.26));
            float sunDot=dot(N,sun);
            float light=smoothstep(-.25,.78,sunDot);
            float rim=pow(1.-clamp(dot(N,V),0.,1.),2.4);
            vec3 p=normalize(vP);
            vec3 col;
            if(earth){
              // Rivages, calottes, nuages mobiles et lumières sur la face nocturne.
              float height=fbm(p*3.1+vec3(3.2,0.,1.4))+.09*fbm(p*21.);
              float land=smoothstep(.563,.577,height);
              float polar=smoothstep(.83,1.,abs(p.y)+.08*n(p*23.));
              float cloud=fbm(p*6.+vec3(uTime*.03,fbm(p*4.)*2.,0.));
              float coast=exp(-abs(height-.566)*36.);
              vec3 ocean=mix(vec3(.026,.13,.32),vec3(.09,.59,.78),coast);
              vec3 soil=mix(vec3(.12,.48,.41),vec3(.79,.73,.46),smoothstep(.59,.77,height));
              col=mix(ocean,soil,land);
              col=mix(col,vec3(.83,.94,1.),max(polar,smoothstep(.52,.76,cloud)*.89));
              float glint=pow(max(0.,dot(reflect(-sun,N),V)),38.);
              col+=vec3(.59,.82,1.)*glint*(1.-land);
              float beacons=smoothstep(.64,.85,n(p*120.))*land*(.5+coast);
              col=col*(.24+1.01*light)+vec3(1.,.61,.21)*beacons*(1.-light);
              col+=vec3(.33,.86,1.)*rim*1.35;
            }else{
              vec3 t=p*2.2+vec3(uSeed);
              float bands=rocky ? fbm(t*2.5)+.1*n(p*52.) : fbm(vec3(t.x*.6,t.y*3.+fbm(t+uTime*.06)*2.,t.z*.6)+uTime*.035);
              col=mix(uDeep,uColor,smoothstep(.25,.78,bands))*(.2+.95*light);
              col+=mix(uColor,vec3(.88,.9,1.),.38)*rim*1.1;
            }
            gl_FragColor=vec4(col,1.);
          }`,
      }),
    [realm.accent, realm.id],
  );
  const spin = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    mat.uniforms.uTime.value += dt;
    if (spin.current) spin.current.rotation.y += Math.min(dt,.1) * (realm.id === "earth-globe" ? .011 : .056);
  });
  return (
    <group>
      <Halo color={realm.accent} size={4.25} opacity={0.72} />
      <mesh ref={spin} material={mat}>
        <sphereGeometry args={[1, 64, 48]} />
      </mesh>
      {/* atmosphère */}
      <mesh scale={1.12}>
        <sphereGeometry args={[1, 48, 32]} />
        <meshBasicMaterial color={realm.accent} transparent opacity={0.12} side={THREE.BackSide} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {realm.id === "saturn" && <OrbitDust color={realm.accent} />}
      {realm.id === "mercury" && <Moonlet color="#e8f4ff" />}
    </group>
  );
}

/** Anneau de poussière de Saturne : des grains en orbite (le Temps qui s'écoule). */
function OrbitDust({ color }: { color: string }) {
  const geo = useMemo(() => {
    const rand = seeded("saturn-dust");
    const arr = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) {
      const a = rand() * Math.PI * 2;
      const r = 1.4 + rand() * 0.55;
      arr.set([Math.cos(a) * r, (rand() - 0.5) * 0.04, Math.sin(a) * r], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    return g;
  }, []);
  const ref = useRef<THREE.Points>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.15;
  });
  return (
    <group rotation={[0.45, 0, 0.2]}>
      <points ref={ref} geometry={geo}>
        <pointsMaterial map={getHalo()} color={color} size={0.065} transparent opacity={0.85} depthWrite={false} />
      </points>
    </group>
  );
}

/** Mus, le royaume d'Horizon qui orbite autour de Mercure comme une lune. */
function Moonlet({ color }: { color: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.5;
    ref.current?.position.set(Math.cos(t) * 1.7, Math.sin(t * 0.7) * 0.3, Math.sin(t) * 1.7);
  });
  return (
    <group ref={ref}>
      <mesh>
        <sphereGeometry args={[0.16, 24, 16]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ Terre et Penumbra */

export function LivingEarth({ realm }: { realm: Realm }) {
  const globe = useRef<THREE.Group>(null);
  const shell = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vV; varying vec3 vP;
          void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.0); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: /* glsl */ `uniform float uTime; varying vec3 vN; varying vec3 vV; varying vec3 vP;
          void main(){
            float rim = pow(1.0-max(dot(normalize(vN),vV),0.0), 2.0);
            // le Goulet (Gauntlet) : un voile hexagonal qui scintille
            vec2 q = vec2(atan(vP.z,vP.x)*6.0, vP.y*7.0);
            float hex = abs(sin(q.x+uTime*0.3)*sin(q.y-uTime*0.2));
            float veil = smoothstep(0.92, 1.0, hex)*0.6 + rim;
            gl_FragColor = vec4(vec3(0.6,0.95,1.0)*veil, veil*0.32);
          }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  useFrame((_, dt) => {
    shell.uniforms.uTime.value += dt;
    if (globe.current) globe.current.rotation.y += Math.min(dt,.1) * .026;
  });
  return (
    <group>
      <Halo color="#51c5ff" size={7.8} opacity={.49} />
      <group ref={globe} rotation-z={-.37}>
        <LivingOrb realm={{ ...realm, accent: "#5fb8d8", id: "earth-globe" }} />
      </group>
      <mesh material={shell} scale={1.28}>
        <sphereGeometry args={[1, 48, 32]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ Tempest */

/** Tempest : le maelström de l'Underworld, une spirale de spectres qui tourne. */
export function Maelstrom({ realm }: { realm: Realm }) {
  const count = 900;
  const geo = useMemo(() => {
    const rand = seeded("tempest");
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const t = rand();
      const a = t * Math.PI * 10 + rand() * 0.6;
      const r = 0.15 + t * 1.3;
      arr.set([Math.cos(a) * r, (1 - t) * -0.9 + (rand() - 0.5) * 0.15, Math.sin(a) * r], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    return g;
  }, []);
  const ref = useRef<THREE.Points>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y -= dt * 0.6;
  });
  return (
    <group>
      <Halo color={realm.accent} size={4} opacity={0.3} />
      <points ref={ref} geometry={geo}>
        <pointsMaterial map={getHalo()} color={realm.accent} size={0.04} transparent opacity={0.8} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      <mesh position={[0, -0.95, 0]}>
        <sphereGeometry args={[0.16, 20, 14]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      {/* âmes arrachées que la tempête emporte */}
      <Sparkles count={30} scale={[3, 1.6, 3]} size={3} speed={0.6} color="#d8e4ff" opacity={0.7} />
    </group>
  );
}

/* ------------------------------------------------------------------ Horizon */

/** Horizon : un rideau d'aurore autour du disque, la membrane entre l'Horizon et l'Umbra lointaine. */
export function HorizonAurora({ radius, dim }: { radius: number; dim: boolean }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uDim: { value: 1 } },
        vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
        fragmentShader: /* glsl */ `uniform float uTime; uniform float uDim; varying vec2 vUv;
          float h(float x){ return fract(sin(x*127.1)*43758.5453); }
          float n(float x){ float i=floor(x), f=fract(x); return mix(h(i),h(i+1.0),f*f*(3.0-2.0*f)); }
          void main(){
            float x = vUv.x*100.0;
            float curtain = n(x + uTime*0.6)*0.6 + n(x*2.3 - uTime*0.4)*0.4;
            float fade = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
            vec3 col = mix(vec3(0.95,0.82,0.45), vec3(0.55,0.95,0.85), n(x*0.3+uTime*0.1));
            float a = curtain * fade * 0.38 * uDim;
            gl_FragColor = vec4(col*.83, a);
          }`,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  useFrame((_, dt) => {
    mat.uniforms.uTime.value += dt;
    mat.uniforms.uDim.value = THREE.MathUtils.lerp(mat.uniforms.uDim.value, dim ? 0.35 : 1, 0.05);
  });
  return (
    <mesh material={mat} position={[0, 1.1, 0]}>
      <cylinderGeometry args={[radius, radius, 2.8, 160, 1, true]} />
    </mesh>
  );
}

/** Donjon assemblé à partir des pièces modulaires : quatre murs à fenêtres et un toit conique. */
function Keep({ props, windows }: { props: Map<string, THREE.Object3D>; windows: string }) {
  const built = useMemo(() => {
    const wall = props.get("Wall_UnevenBrick_Window_Thin_Round");
    const roof = props.get("Roof_Tower_RoundTiles");
    if (!wall || !roof) return null;
    const box = new THREE.Box3().setFromObject(wall);
    const size = box.getSize(new THREE.Vector3());
    const centre = box.getCenter(new THREE.Vector3());
    const along = Math.max(size.x, size.z);
    const alongX = size.x >= size.z;
    const scale = 0.32 / along; // une face de 0,32 : le donjon tient sur l'île
    const floors = 2;
    const group = new THREE.Group();
    for (let f = 0; f < floors; f++) {
      for (let i = 0; i < 4; i++) {
        const w = wall.clone();
        w.position.set(-centre.x, -box.min.y + f * size.y, -centre.z);
        const holder = new THREE.Group();
        holder.add(w);
        if (!alongX) holder.rotation.y = Math.PI / 2;
        const face = new THREE.Group();
        holder.position.z = along / 2;
        face.add(holder);
        face.rotation.y = (i * Math.PI) / 2;
        group.add(face);
      }
    }
    const r = roof.clone();
    const rb = new THREE.Box3().setFromObject(roof);
    const rs = rb.getSize(new THREE.Vector3());
    const rc = rb.getCenter(new THREE.Vector3());
    const rScale = (along * 1.15) / Math.max(rs.x, rs.z);
    const roofHolder = new THREE.Group();
    r.position.set(-rc.x, -rb.min.y, -rc.z);
    roofHolder.add(r);
    roofHolder.scale.setScalar(rScale);
    roofHolder.position.y = floors * size.y;
    group.add(roofHolder);
    group.scale.setScalar(scale);
    return { parts: mergeByMaterial([group]), top: floors * size.y * scale };
  }, [props]);
  useEffect(() => () => built?.parts.forEach((m) => m.geometry.dispose()), [built]);
  if (!built) return null;
  return (
    <group position={[0, 0.04, 0]}>
      {built.parts.map((m, i) => <mesh key={i} geometry={m.geometry} material={m.material} />)}
      <pointLight position={[0, built.top * 0.6, 0]} color={windows} intensity={1.2} distance={1.6} decay={2} />
      <group position={[0, built.top * 0.55, 0]}>
        <Halo color={windows} size={0.6} opacity={0.35} />
      </group>
    </group>
  );
}

/** Pyramide à degrés d'obsidienne : marches noires et vitreuses, joints de lumière, temple au sommet. */
function StepPyramid({ glow }: { glow: string }) {
  const stone = useMemo(() => new THREE.MeshStandardMaterial({ color: "#14121a", roughness: 0.15, metalness: 0.7, flatShading: true }), []);
  const seam = useMemo(() => glowMat(glow, 1.8), [glow]);
  const steps = 5;
  return (
    <group position={[0, 0.06, 0]}>
      {Array.from({ length: steps }, (_, i) => {
        const w = 0.9 - i * 0.16;
        const y = i * 0.12 + 0.06;
        return (
          <group key={i} position={[0, y, 0]}>
            <mesh material={stone}>
              <boxGeometry args={[w, 0.12, w]} />
            </mesh>
            <mesh material={seam} position={[0, 0.062, 0]}>
              <boxGeometry args={[w + 0.01, 0.008, w + 0.01]} />
            </mesh>
          </group>
        );
      })}
      <mesh material={seam} position={[0, steps * 0.12 + 0.1, 0]}>
        <octahedronGeometry args={[0.07, 0]} />
      </mesh>
      <pointLight position={[0, steps * 0.12 + 0.2, 0]} color={glow} intensity={1.5} distance={2} decay={2} />
      <group position={[0, steps * 0.12 + 0.1, 0]}>
        <Halo color={glow} size={0.9} opacity={0.45} />
      </group>
    </group>
  );
}

/** Paradoxe : des éclats de roc flottent pointe en bas et tournent à contresens. */
function Shards({ id, color }: { id: string; color: string }) {
  const ref = useRef<THREE.Group>(null);
  const shards = useMemo(() => {
    const rand = seeded(id + "shards");
    return Array.from({ length: 7 }, (_, i) => ({
      a: (i / 7) * Math.PI * 2,
      r: 0.35 + rand() * 0.45,
      y: 0.45 + rand() * 0.6,
      s: 0.08 + rand() * 0.1,
      spin: (rand() - 0.5) * 2,
    }));
  }, [id]);
  const crystal = useMemo(
    () => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.1, flatShading: true, transparent: true, opacity: 0.9 }),
    [color],
  );
  useFrame(({ clock }, dt) => {
    const g = ref.current;
    if (!g) return;
    g.rotation.y -= dt * 0.25;
    g.children.forEach((c, i) => {
      c.rotation.y += dt * shards[i].spin;
      c.position.y = shards[i].y + Math.sin(clock.elapsedTime * 0.8 + i) * 0.05;
    });
  });
  return (
    <group ref={ref}>
      {shards.map((sh, i) => (
        <group key={i} position={[Math.cos(sh.a) * sh.r, sh.y, Math.sin(sh.a) * sh.r]} scale={sh.s}>
          {/* cristal retourné, pointe vers le bas : la logique s'inverse */}
          <mesh material={crystal} rotation={[Math.PI, 0, 0]} scale={[0.7, 1.6, 0.7]}>
            <octahedronGeometry args={[1, 0]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Particules qui tombent d'un point et se perdent : lumière du Haut-Umbra, larmes d'Oblivion. */
function Fall({ from, color, height, count = 60, spread = 0.12, speed = 0.3, size = 0.06 }: {
  from: [number, number, number]; color: string; height: number; count?: number; spread?: number; speed?: number; size?: number;
}) {
  const { geo, seeds } = useMemo(() => {
    const rand = seeded(from.join(","));
    const seeds = Array.from({ length: count }, () => ({ t: rand(), dx: (rand() - 0.5) * spread, dz: (rand() - 0.5) * spread }));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
    return { geo, seeds };
  }, [from, count, spread]);
  useFrame((_, dt) => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      s.t = (s.t + dt * speed) % 1;
      pos.setXYZ(i, from[0] + s.dx * (1 + s.t), from[1] - s.t * s.t * height, from[2] + s.dz * (1 + s.t));
    }
    pos.needsUpdate = true;
  });
  return (
    <points geometry={geo}>
      <pointsMaterial map={getHalo()} color={color} size={size} transparent opacity={0.8} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

/** Haut-Umbra : la coupe déborde de lumière de rêve, qui ruisselle le long de la tige. */
export function ChaliceGlow({ realm }: { realm: Realm }) {
  const liquid = useMemo(() => {
    const m = glowMat(realm.accent, 1.4);
    m.transparent = true;
    m.opacity = 0.85;
    return m;
  }, [realm.accent]);
  const rim = useMemo(() => glowMat("#f0d98a", 2), []);
  const spills = useMemo(
    () => [0, 1, 2, 3].map((i) => [Math.cos(i * 1.57 + 0.4) * 1.55, 5.0, Math.sin(i * 1.57 + 0.4) * 1.55] as [number, number, number]),
    [],
  );
  return (
    <group>
      <mesh material={liquid} position={[0, 4.98, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.48, 48]} />
      </mesh>
      <mesh material={rim} position={[0, 5.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.56, 0.035, 6, 64]} />
      </mesh>
      <group position={[0, 5.2, 0]}>
        <Halo color={realm.accent} size={5.5} opacity={0.35} />
      </group>
      {spills.map((f, i) => (
        <Fall key={i} from={f} color={realm.accent} height={3.2} count={45} speed={0.22} size={0.08} />
      ))}
      <Sparkles position={[0, 5.6, 0]} count={40} scale={[3, 1.2, 3]} size={4} speed={0.3} color="#fff4d0" opacity={0.8} />
    </group>
  );
}

/** Oblivion : le Linceul tourbillonne autour de la coupe sombre, des âmes pâles montent du gouffre. */
export function ShroudVortex({ realm }: { realm: Realm }) {
  const count = 700;
  const geo = useMemo(() => {
    const rand = seeded("shroud");
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const r = 1.25 + rand() * 1.1;
      arr.set([Math.cos(a) * r, (rand() - 0.5) * 0.35 - 0.1, Math.sin(a) * r], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    return g;
  }, []);
  const ref = useRef<THREE.Points>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.15;
  });
  const rim = useMemo(() => glowMat("#9fb0d8", 1.4), []);
  return (
    <group>
      <points ref={ref} geometry={geo}>
        <pointsMaterial map={getHalo()} color="#7d7896" size={0.06} transparent opacity={0.55} depthWrite={false} />
      </points>
      <mesh material={rim} position={[0, 0.07, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.1, 0.025, 6, 64]} />
      </mesh>
      {/* surface de cendre sombre, puis le gouffre : un disque noir et une lueur froide */}
      <mesh position={[0, 0.068, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.1, 48]} />
        <meshStandardMaterial color="#1d1a26" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.075, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.55, 40]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      <Halo color={realm.accent} size={3.4} opacity={0.25} />
      <Sparkles position={[0, 0.8, 0]} count={35} scale={[1, 1.6, 1]} size={3} speed={0.4} color="#dfe6ff" opacity={0.7} />
    </group>
  );
}

/**
 * Defiler Wyrm : le serpent corrompu émerge d'un bassin de corruption en trois anneaux,
 * écailles sombres, crête violette luisante, tête dressée qui oscille.
 */
export function LivingWyrm({ realm }: { realm: Realm }) {
  const scales = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1e1628", roughness: 0.5, metalness: 0.3, flatShading: true }), []);
  const belly = useMemo(() => new THREE.MeshStandardMaterial({ color: "#4a3a5e", roughness: 0.7, flatShading: true }), []);
  const crest = useMemo(() => glowMat(realm.accent, 1.8), [realm.accent]);
  const eyes = useMemo(() => glowMat("#f0c8ff", 3), []);
  const ooze = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1a1024", emissive: "#5a2a8a", emissiveIntensity: 0.5, roughness: 0.3 }), []);
  const rockM = useMemo(() => stdMat("#17121c"), []);
  const pool = useMemo(() => islandGeometry(seeded("wyrm"), 1.25, 0.8).g, []);
  // trois anneaux qui sortent du bassin, de plus en plus petits
  const humps = useMemo(
    () =>
      [
        { x: -0.75, r: 0.32, t: 0.13 },
        { x: -0.15, r: 0.36, t: 0.145 },
        { x: 0.45, r: 0.28, t: 0.12 },
      ].map((h) => ({ ...h, geo: new THREE.TorusGeometry(h.r, h.t, 8, 18, Math.PI) })),
    [],
  );
  const neck = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.8, 0, 0),
      new THREE.Vector3(0.95, 0.45, 0),
      new THREE.Vector3(0.85, 0.9, 0.05),
      new THREE.Vector3(0.62, 1.15, 0.1),
    ]);
    return { geo: new THREE.TubeGeometry(curve, 24, 0.12, 8, false), end: curve.getPointAt(1) };
  }, []);
  const head = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (head.current) {
      head.current.rotation.z = Math.sin(clock.elapsedTime * 0.7) * 0.12;
      head.current.rotation.y = Math.sin(clock.elapsedTime * 0.45) * 0.25;
    }
  });
  return (
    <group>
      <mesh geometry={pool} material={rockM} />
      <mesh material={ooze} position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.05, 40]} />
      </mesh>
      {humps.map((h, i) => (
        <group key={i} position={[h.x, 0.06, 0]}>
          <mesh geometry={h.geo} material={scales} />
          {/* crête : quelques épines luisantes sur le dos */}
          {[0.25, 0.5, 0.75].map((f) => {
            const a = Math.PI * f;
            return (
              <mesh key={f} material={crest} position={[Math.cos(a) * h.r, Math.sin(a) * h.r + h.t * 0.9, 0]} rotation={[0, 0, a - Math.PI / 2]}>
                <coneGeometry args={[0.04, 0.14, 4]} />
              </mesh>
            );
          })}
        </group>
      ))}
      <group position={[0, 0.06, 0]}>
        <mesh geometry={neck.geo} material={scales} />
        <group ref={head} position={neck.end}>
          {/* tête : un museau allongé, mâchoire claire, yeux qui luisent */}
          <mesh material={scales} rotation={[0, 0, Math.PI / 2 + 0.35]} scale={[1, 1.1, 0.8]}>
            <coneGeometry args={[0.15, 0.48, 6]} />
          </mesh>
          <mesh material={belly} position={[-0.12, -0.08, 0]} rotation={[0, 0, Math.PI / 2 + 0.5]} scale={[0.7, 0.9, 0.6]}>
            <coneGeometry args={[0.12, 0.36, 6]} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={side} material={eyes} position={[-0.02, 0.07, side * 0.09]}>
              <sphereGeometry args={[0.03, 8, 6]} />
            </mesh>
          ))}
          {[-1, 1].map((side) => (
            <mesh key={side} material={crest} position={[0.1, 0.13, side * 0.07]} rotation={[side * 0.4, 0, -0.9]}>
              <coneGeometry args={[0.03, 0.2, 4]} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

/** Defiler Wyrm : une aura de corruption et des spores violettes autour du serpent. */
export function WyrmAura({ realm }: { realm: Realm }) {
  return (
    <group>
      <Halo color={realm.accent} size={4.2} opacity={0.3} />
      <Sparkles count={40} scale={[2.6, 1.4, 2.6]} size={3} speed={0.25} color="#c9a0ff" opacity={0.7} />
      <pointLight color={realm.accent} intensity={2} distance={4} decay={2} />
    </group>
  );
}
