import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Attributs communs à fusionner, avec la valeur d'un modèle qui ne les porte pas. */
const ATTRIBUTES = [["position", 3], ["normal", 3], ["uv", 2], ["color", 4]] as const;

/** Le décor immobile d'une île : un seul dessin par matière, au lieu d'un par arbre, pierre ou coffre. */
export function mergeByMaterial(objects: THREE.Object3D[]) {
  const groups = new Map<THREE.Material, THREE.BufferGeometry[]>();
  for (const root of objects) {
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || Array.isArray(mesh.material)) return;
      const source = mesh.geometry, count = source.attributes.position.count;
      const g = new THREE.BufferGeometry();
      for (const [name, size] of ATTRIBUTES) {
        const from = source.getAttribute(name);
        if (name === "color" && !mesh.material.vertexColors) continue;
        // les modèles compressés stockent des entiers : repasser en décimaux avant de déplacer les sommets
        const values = new Float32Array(count * size).fill(name === "color" ? 1 : 0);
        if (from) for (let i = 0; i < count; i++) for (let k = 0; k < Math.min(size, from.itemSize); k++) values[i * size + k] = from.getComponent(i, k);
        g.setAttribute(name, new THREE.BufferAttribute(values, size));
      }
      const index = source.index;
      g.setIndex(Array.from({ length: index?.count ?? count }, (_, i) => index?.getX(i) ?? i));
      g.applyMatrix4(mesh.matrixWorld);
      const list = groups.get(mesh.material) ?? [];
      list.push(g);
      groups.set(mesh.material, list);
    });
  }
  return [...groups].map(([material, list]) => ({ material, geometry: mergeGeometries(list) }));
}
