import { Suspense, useLayoutEffect, useMemo } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import { modelFootprint, modelUrl } from "../../data/models3d";

export interface PlacedModel {
  key: string;
  model: string;
  /** Position au sol, en pixels de l'image. */
  x: number;
  y: number;
  rotation: number;
  size: number;
  selected: boolean;
  hidden: boolean;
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

function Model({ item }: { item: PlacedModel }) {
  const { scene } = useGLTF(modelUrl(item.model));
  const { object, scale, offset } = useMemo(() => {
    const clone = SkeletonUtils.clone(scene);
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const footprint = Math.max(size.x, size.z) || 1;
    const k = modelFootprint(item.model, item.size) / footprint;
    return { object: clone, scale: k, offset: [-center.x, -box.min.y, -center.z] as [number, number, number] };
  }, [scene, item.model, item.size]);
  const ground = modelFootprint(item.model, item.size) * 0.48;

  return (
    <group position={[item.x, 0, item.y]} rotation-y={(-item.rotation * Math.PI) / 180}>
      {/* ombre de contact : un disque sombre et doux pour poser le modèle sur la carte */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.05} renderOrder={-1}>
        <circleGeometry args={[ground, 32]} />
        <meshBasicMaterial color="#05060f" transparent opacity={0.16} depthWrite={false} />
      </mesh>
      {(item.selected || item.hidden) && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.1}>
          <ringGeometry args={[ground * 1.08, ground * 1.08 + 1.2, 48]} />
          <meshBasicMaterial color={item.selected ? "#ecdcb0" : "#8f8670"} transparent opacity={item.selected ? 0.95 : 0.6} depthWrite={false} />
        </mesh>
      )}
      <group scale={scale}>
        <primitive object={object} position={offset} />
      </group>
    </group>
  );
}

export default function ModelLayer({
  models,
  view,
  width,
  height,
  mapHeight,
}: {
  models: PlacedModel[];
  view: View;
  width: number;
  height: number;
  mapHeight: number;
}) {
  return (
    <Canvas className="pm-models" flat frameloop="demand" dpr={[1, 2]} gl={{ alpha: true, antialias: true }} camera={{ manual: true }} style={{ pointerEvents: "none" }}>
      <ObliqueCamera view={view} width={width} height={height} mapHeight={mapHeight} />
      <hemisphereLight args={["#fff6e4", "#3a3550", 1.1]} />
      <directionalLight position={[-1.4, 2, 1.6]} intensity={2.6} color="#fff1d6" />
      <directionalLight position={[1.2, 1, -0.6]} intensity={0.5} color="#cfd8ff" />
      {models.map((m) => (
        <Suspense key={m.key} fallback={null}>
          <Model item={m} />
        </Suspense>
      ))}
    </Canvas>
  );
}
