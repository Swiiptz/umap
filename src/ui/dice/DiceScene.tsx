import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, use, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { layout, REST_HEIGHT, restingRotation, VERTICES } from "./d10";
import { engraving } from "./engraving";

const GOLD = new THREE.Color("#e8c987"), HIT = new THREE.Color("#62e6f2"), ONE = new THREE.Color("#ff6a55");
const UP = new THREE.Vector3(0, 1, 0);
/** Les dés arrivent tous de la droite, à la même allure : leurs trajets restent parallèles et ne se croisent pas. */
const ENTRY = new THREE.Vector3(1, 0, 0.32).normalize();
const AXIS = new THREE.Vector3().crossVectors(UP, ENTRY).normalize();
const SPARKS = 16;
const FOV = 30;
const EASE = (t: number) => 1 - (1 - t) ** 2.4;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export interface Throw {
  dice: number[];
  difficulty: number;
  key: number;
}

/** Les dés roulent puis se posent sur le résultat déjà tiré : la scène montre le jet, elle ne le décide pas. */
export default function DiceScene({ roll, onSettled }: { roll: Throw; onSettled(): void }) {
  return <Canvas shadows="percentage" dpr={[1, 2]} frameloop="demand" gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }} camera={{ fov: FOV }} aria-hidden="true">
    <Suspense fallback={null}>
      <Table key={roll.key} roll={roll} onSettled={onSettled} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.6} color="#ffe2ae" position={[-5, 6, 4]} scale={[7, 2.5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.7} color="#8fb8ff" position={[6, 4, -5]} scale={[6, 4, 1]} target={[0, 0, 0]} />
        <Lightformer form="ring" intensity={1.5} color="#ffffff" position={[0, 9, 0]} scale={3} target={[0, 0, 0]} />
      </Environment>
    </Suspense>
  </Canvas>;
}

function Table({ roll, onSettled }: { roll: Throw; onSettled(): void }) {
  const art = use(engraving());
  const { camera, size, invalidate } = useThree();
  const aspect = size.width / size.height;
  // la disposition ne change pas en cours de jet, même si la fenêtre bouge
  const plan = useMemo(() => layout(roll.dice.length, aspect), [roll]); // eslint-disable-line react-hooks/exhaustive-deps
  const width = plan.cols * 2.35 + 0.7, depth = plan.rows * 2.35 + 0.7;

  useLayoutEffect(() => {
    const half = Math.tan((FOV * Math.PI) / 360);
    const distance = Math.max(width / (2 * half * aspect), depth / (2 * half), 4.4 / half / 2) + 1.4;
    camera.position.set(0, distance * 0.93, distance * 0.36);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, aspect, width, depth, invalidate]);

  const dice = useMemo(() => roll.dice.map((value, i) => {
    const spot = plan.spots[i];
    const state = value === 1 ? "one" : value >= roll.difficulty ? "hit" : "miss";
    return {
      state,
      spot: new THREE.Vector3(spot.x + (Math.random() - 0.5) * 0.12, 0, spot.z + (Math.random() - 0.5) * 0.12),
      rest: new THREE.Quaternion().setFromAxisAngle(UP, (Math.random() - 0.5) * 0.5).multiply(restingRotation(value)),
      delay: spot.col * 0.07 + spot.row * 0.05 + Math.random() * 0.03,
      time: 1.35 + Math.random() * 0.12,
      yaw: (Math.random() - 0.5) * 2.4,
      hop: 1.5 + Math.random() * 0.9,
      material: new THREE.MeshPhysicalMaterial({
        map: art.map, metalnessMap: art.mask, metalness: 0.85, roughness: 0.27, clearcoat: 0.8, clearcoatRoughness: 0.18,
        emissiveMap: art.mask, emissive: GOLD.clone(), emissiveIntensity: 0.12,
      }),
      halo: new THREE.MeshBasicMaterial({
        map: art.glow, color: state === "one" ? ONE : HIT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      }),
    };
  }), [roll, plan, art]);
  useLayoutEffect(() => () => dice.forEach((d) => { d.material.dispose(); d.halo.dispose(); }), [dice]);

  const reach = Math.max(width, 7) * 1.25;
  const end = Math.max(...dice.map((d) => d.delay + d.time));
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const ring = useRef<THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>>(null);
  const start = useRef<number | null>(null);
  const told = useRef(false);
  const tools = useMemo(() => ({ q: new THREE.Quaternion(), turn: new THREE.Quaternion(), v: new THREE.Vector3(), c: new THREE.Color() }), []);
  const botch = !dice.some((d) => d.state === "hit") && dice.some((d) => d.state === "one");
  const lucky = dice.some((d) => d.state === "hit");

  const sparks = useMemo(() => {
    const lit = dice.filter((d) => d.state !== "miss");
    const seeds = lit.flatMap((d) => Array.from({ length: SPARKS }, () => {
      const a = Math.random() * Math.PI * 2, s = 0.7 + Math.random() * 1.5;
      return { d, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 1.6 + Math.random() * 2.6, life: 0.6 + Math.random() * 0.6 };
    }));
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(seeds.length * 3).fill(-99), 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(seeds.length * 3), 3));
    return { seeds, geometry };
  }, [dice]);
  useLayoutEffect(() => () => sparks.geometry.dispose(), [sparks]);

  useFrame(() => {
    start.current ??= performance.now();
    const now = calm() ? end + 9 : (performance.now() - start.current) / 1000;
    dice.forEach((d, i) => {
      const mesh = meshes.current[i];
      if (!mesh) return;
      const t = THREE.MathUtils.clamp((now - d.delay) / d.time, 0, 1);
      const left = (1 - EASE(t)) * reach;
      // roule sur la distance qu'il lui reste : l'arrêt tombe exactement sur la bonne face
      tools.turn.setFromAxisAngle(AXIS, left * 1.05);
      tools.q.setFromAxisAngle(UP, (1 - t) * d.yaw).multiply(tools.turn).multiply(d.rest);
      mesh.quaternion.copy(tools.q);
      let low = 0;
      for (const p of VERTICES) low = Math.min(low, tools.v.copy(p).applyQuaternion(tools.q).y);
      const hop = Math.abs(Math.cos(t ** 0.8 * Math.PI * 2.5)) * d.hop * (1 - t) ** 2.2;
      mesh.position.copy(d.spot).addScaledVector(ENTRY, left).setY(hop - low);
      mesh.visible = now >= d.delay;

      const lit = THREE.MathUtils.smoothstep(now - d.delay - d.time, 0, 0.35);
      const flash = Math.max(0, 1 - (now - d.delay - d.time) / 0.9) * lit;
      d.material.emissive.copy(tools.c.copy(GOLD).lerp(d.state === "one" ? ONE : HIT, d.state === "miss" ? 0 : lit));
      d.material.emissiveIntensity = d.state === "miss" ? 0.12 : 0.12 + lit * 0.95 + flash * 1.6;
      d.material.color.setScalar(d.state === "miss" ? 1 - lit * 0.3 : 1);
      d.halo.opacity = d.state === "miss" ? 0 : lit * 0.26 + flash * 0.45;
    });

    const { seeds, geometry } = sparks;
    seeds.forEach((s, i) => {
      const age = now - s.d.delay - s.d.time, live = age > 0 && age < s.life;
      if (live) geometry.attributes.position.setXYZ(i, s.d.spot.x + s.vx * age, REST_HEIGHT + s.vy * age - 3.4 * age * age, s.d.spot.z + s.vz * age);
      else geometry.attributes.position.setXYZ(i, 0, -99, 0);
      tools.c.copy(s.d.state === "one" ? ONE : HIT).lerp(GOLD, i % 3 ? 0 : 0.8).multiplyScalar(live ? 1 - age / s.life : 0);
      geometry.attributes.color.setXYZ(i, tools.c.r, tools.c.g, tools.c.b);
    });
    geometry.attributes.position.needsUpdate = geometry.attributes.color.needsUpdate = true;

    if (ring.current) {
      const done = THREE.MathUtils.smoothstep(now - end, 0, 0.5);
      ring.current.rotation.z = (1 - EASE(Math.min(1, now / (end + 0.4)))) * 1.6;
      ring.current.material.color.copy(GOLD).lerp(botch ? ONE : HIT, botch ? done : lucky ? done * 0.45 : 0);
      ring.current.material.opacity = Math.min(1, now * 1.6) * (0.2 + Math.max(0, 1 - Math.abs(now - end - 0.25) / 0.5) * 0.4 + (lucky || botch ? done * 0.1 : 0));
    }
    if (!told.current && now >= end) {
      told.current = true;
      onSettled();
    }
    if (now < end + 1.6) invalidate();
  });

  const span = Math.max(width, depth) / 2 + 2;
  const seal = Math.max(Math.min(width * 1.12, depth * 2.2), 5);
  return <>
    <ambientLight intensity={0.5} color="#a9bdf5" />
    <directionalLight position={[-4, 11, 5]} intensity={2.4} color="#ffe9c4" castShadow shadow-mapSize={[1024, 1024]} shadow-radius={6}
      shadow-camera-left={-span} shadow-camera-right={span} shadow-camera-top={span} shadow-camera-bottom={-span} shadow-camera-near={1} shadow-camera-far={26} />
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[80, 80]} />
      <shadowMaterial opacity={0.5} />
    </mesh>
    <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.01}>
      <planeGeometry args={[seal, seal]} />
      <meshBasicMaterial map={art.circle} transparent opacity={0} depthWrite={false} toneMapped={false} />
    </mesh>
    {dice.map((d, i) => <group key={i}>
      <mesh ref={(m) => { meshes.current[i] = m; }} geometry={art.geometry} material={d.material} castShadow receiveShadow visible={false} />
      {d.state !== "miss" && <mesh rotation-x={-Math.PI / 2} position={[d.spot.x, 0.02, d.spot.z]} material={d.halo}>
        <planeGeometry args={[3.7, 3.7]} />
      </mesh>}
    </group>)}
    <points geometry={sparks.geometry} frustumCulled={false}>
      <pointsMaterial map={art.glow} size={0.3} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  </>;
}
