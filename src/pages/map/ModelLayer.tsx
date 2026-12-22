import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { ShadowMesh } from "three/addons/objects/ShadowMesh.js";
import * as THREE from "three";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import { modelFootprint, modelUrl } from "../../data/models3d";

export function preloadModels(ids: string[]) {
  for (const id of ids) useGLTF.preload(modelUrl(id));
}

export interface PlacedModel {
  key: string;
  model: string;
  /** Position au sol, en pixels de l'image. */
  x: number;
  y: number;
  rotation: number;
  size: number;
  selected: boolean;
  hovered?: boolean;
  tint?: string;
  hidden: boolean;
  preview?: boolean;
}

interface View {
  x: number;
  y: number;
  s: number;
}

/** Inclinaison de la vue : un mètre de hauteur remonte de K pixels à l'écran. */
const K = 0.58;

/**
 * Caméra oblique : le sol (X, Z) tombe exactement sur l'image de la carte, quel que soit le zoom,
 * et la hauteur (Y) remonte à l'écran pour donner du relief. Les modèles vivent en pixels de l'image :
 * le zoom de la carte les met donc à l'échelle sans calcul de plus.
 */
function ObliqueCamera({ view, width, height, mapHeight }: { view: View; width: number; height: number; mapHeight: number }) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    const L = -view.x / view.s;
    const R = (width - view.x) / view.s;
    const T = -view.y / view.s;
    const B = (height - view.y) / view.s;
    const D = 2 * (mapHeight + 400);
    camera.position.set(0, 0, 0);
    camera.rotation.set(0, 0, 0);
    camera.updateMatrixWorld(true);
    // r3f recalcule la projection au redimensionnement : on la garde à la main
    camera.updateProjectionMatrix = () => {};
    camera.projectionMatrix.set(
      2 / (R - L), 0, 0, -(R + L) / (R - L),
      0, (2 * K) / (B - T), -2 / (B - T), 1 + (2 * T) / (B - T),
      0, -2 / D, -2 / D, 1 - 200 / D,
      0, 0, 0, 1,
    );
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    invalidate();
  }, [camera, invalidate, view, width, height, mapHeight]);
  return null;
}

function contactTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(48,48,0,48,48,48);
  gradient.addColorStop(0,"#fff");
  gradient.addColorStop(.34,"#ffffffbb");
  gradient.addColorStop(.7,"#ffffff32");
  gradient.addColorStop(1,"#ffffff00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,96,96);
  return new THREE.CanvasTexture(canvas);
}

// Seul le modèle actif projette sa géométrie. Le tampon stencil évite
// de cumuler l'opacité quand plusieurs faces recouvrent le même pixel.
function ProjectedShadow({object}:{object:THREE.Object3D}) {
  const shadows = useMemo(()=>{
    const list:ShadowMesh[]=[];
    object.traverse(mesh=>{
      if (!(mesh instanceof THREE.Mesh) || mesh instanceof THREE.SkinnedMesh) return;
      const shadow=new ShadowMesh(mesh);
      shadow.material.opacity=.19;
      shadow.renderOrder=-2;
      list.push(shadow);
    });
    return list;
  },[object]);
  const floor = useMemo(()=>new THREE.Plane(new THREE.Vector3(0,1,0),0),[]);
  const sun = useMemo(()=>new THREE.Vector4(-.7,1,.8,0),[]);
  useEffect(()=>()=>shadows.forEach(shadow=>shadow.material.dispose()),[shadows]);
  useFrame(()=>{
    object.updateWorldMatrix(true,true);
    for(const shadow of shadows) {
      shadow.update(floor,sun);
      shadow.matrixWorldNeedsUpdate=true;
    }
  });
  return <>{shadows.map(shadow=><primitive object={shadow} key={shadow.uuid}/>)}</>;
}

function useModelObject(item: Pick<PlacedModel, "model" | "tint" | "preview">) {
  const { scene } = useGLTF(modelUrl(item.model));
  const result = useMemo(() => {
    const clone = SkeletonUtils.clone(scene);
    const materials: THREE.Material[] = [];
    if (item.preview || item.tint) {
      const copyMaterial = (source: THREE.Material) => {
        const mat = source.clone();
        if (item.tint && "color" in mat && mat.color instanceof THREE.Color) {
          mat.color.lerp(new THREE.Color(item.tint), .62);
        }
        if (item.preview) {
          mat.transparent = true;
          mat.opacity *= .56;
          mat.depthWrite = false;
        }
        materials.push(mat);
        return mat;
      };
      clone.traverse(child => {
        if (child instanceof THREE.Mesh) child.material = Array.isArray(child.material) ? child.material.map(copyMaterial) : copyMaterial(child.material);
      });
    }
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const footprint = Math.max(size.x, size.z) || 1;
    return { object: clone, footprint, materials, center, size, offset: [-center.x, -box.min.y, -center.z] as [number, number, number] };
  }, [scene, item.preview, item.tint]);
  useEffect(() => () => result.materials.forEach(m => m.dispose()), [result]);
  return result;
}

type PortraitProps = { model: string; tint?: string; rotation?: number };

function PortraitObject(props: PortraitProps) {
  const { object, center, size } = useModelObject(props);
  const viewport = useThree(state => state.viewport);
  const angle = Math.PI / 5 - THREE.MathUtils.degToRad(props.rotation ?? 0);
  const c = Math.abs(Math.cos(angle)), s = Math.abs(Math.sin(angle));
  const width = size.x * c + size.z * s;
  const height = size.y * Math.cos(.48) + (size.x * s + size.z * c) * Math.sin(.48);
  const scale = .9 * Math.min(viewport.width / (width || 1), viewport.height / (height || 1));
  return <group rotation-x={.48} scale={scale}>
    <group rotation-y={angle}>
      <primitive object={object} position={[-center.x,-center.y,-center.z]} />
    </group>
  </group>;
}

export function ModelPortrait(props: PortraitProps) {
  return <Canvas orthographic flat camera={{position:[0,0,10], zoom:50}}
    frameloop="demand" dpr={[1.5,2]} gl={{alpha:true,antialias:true}}>
    <hemisphereLight args={["#fff6ed","#837591",1.6]} />
    <directionalLight position={[-3,4,4]} color="#fff1d6" intensity={2.6}/>
    <directionalLight position={[3,2,-2]} color="#abdfff" intensity={1.6}/>
    <Suspense fallback={null}><PortraitObject {...props}/></Suspense>
  </Canvas>;
}

function Model({ item, contact }: { item: PlacedModel; contact: THREE.Texture }) {
  const { object, footprint, offset } = useModelObject(item);
  const scale = modelFootprint(item.model, item.size) / footprint;
  const stage = useRef<THREE.Group>(null);
  const elapsed = useRef(item.preview || matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0);
  useFrame(({invalidate},dt) => {
    if (!stage.current) return;
    if (elapsed.current >= 1) {
      const lift = item.hovered && !matchMedia("(prefers-reduced-motion: reduce)").matches ? ground * .16 : 0;
      const delta = lift - stage.current.position.y;
      if (Math.abs(delta) < .02) { stage.current.position.y = lift; return; }
      stage.current.position.y += delta * (1 - Math.exp(-22 * Math.min(dt,.04)));
      invalidate();
      return;
    }
    elapsed.current = Math.min(1, elapsed.current+Math.min(dt,.035)/.2);
    const t = elapsed.current;
    stage.current.position.y = 11 * (1-t)**3;
    stage.current.scale.setScalar(1 - .11 * (1-t)**2 + .046 * Math.sin(t*Math.PI));
    invalidate();
  });
  const ground = modelFootprint(item.model, item.size) * 0.48;

  return (
    <>
    <group position={[item.x, 0, item.y]} rotation-y={(-item.rotation * Math.PI) / 180}>
      {/* ombre de contact : un disque sombre et doux pour poser le modèle sur la carte */}
      <mesh rotation-x={-Math.PI / 2} position={[ground*.12,.05,-ground*.12]} renderOrder={-1}>
        <planeGeometry args={[ground*3,ground*2.7]} />
        <meshBasicMaterial map={contact} color="#090718" transparent opacity={item.preview ? .24 : .54} depthWrite={false} />
      </mesh>
      {item.selected && <mesh rotation-x={-Math.PI / 2} position-y={.06}>
        <planeGeometry args={[ground*3.5,ground*3.5]} />
        <meshBasicMaterial map={contact} color={item.preview ? "#67dcff" : "#ffd891"} transparent opacity={.42} depthWrite={false}/>
      </mesh>}
      {(item.selected || item.hidden) && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.1}>
          <ringGeometry args={[ground * 1.08, ground * 1.08 + 1.2, 48]} />
          <meshBasicMaterial color={item.preview ? "#72e0fb" : item.selected ? "#ffe5a7" : "#8f8670"} transparent opacity={item.selected ? 0.95 : 0.6} depthWrite={false} />
        </mesh>
      )}
      <group ref={stage}>
        <group scale={scale}><primitive object={object} position={offset} /></group>
      </group>
    </group>
    {item.selected && !item.preview && <ProjectedShadow object={object}/>}
    </>
  );
}

export default function ModelLayer({
  children,
  plane,
  models,
  view,
  width,
  height,
  mapHeight,
}: {
  children?: React.ReactNode;
  plane?: string | null;
  models: PlacedModel[];
  view: View;
  width: number;
  height: number;
  mapHeight: number;
}) {
  // Conserver les mêmes lumières pour éviter de recompiler les matériaux.
  const [sky, key, rim, power] =
    plane === "Magique" ? ["#decaff", "#f0d7ff", "#89ffee", 2.35] as const :
    ["#ececff", "#fff1d6", "#a6dcff", 2.6] as const;
  const contact = useMemo(contactTexture,[]);
  useEffect(() => () => contact.dispose(), [contact]);
  return (
    <Canvas className="pm-models" flat frameloop="demand" dpr={[1, 2]} gl={{ alpha: true, antialias: true, stencil: true }} camera={{ manual: true }} style={{ pointerEvents: "none" }}>
      <ObliqueCamera view={view} width={width} height={height} mapHeight={mapHeight} />
      {children}
      <hemisphereLight color={sky} groundColor="#4b395e" intensity={1.35} />
      <directionalLight position={[-1.4, 2, 1.6]} intensity={power} color={key} />
      <directionalLight position={[1.2, 1, -0.6]} intensity={1.05} color={rim} />
      {models.map((m) => (
        <Suspense key={m.key} fallback={null}>
          <Model item={m} contact={contact} />
        </Suspense>
      ))}
    </Canvas>
  );
}
