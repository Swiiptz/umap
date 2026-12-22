import { Matrix4, Quaternion, Vector3 } from "three";

/** Géométrie d'un vrai d10 : trapézoèdre pentagonal, dix cerfs-volants plans, l'axe des pointes selon z. */
const POINT = 1.12;
const COS = Math.cos(Math.PI / 5);
/** Relief de la ceinture qui rend chaque face exactement plane. */
const BELT = (POINT * (1 - COS)) / (1 + COS);

const belt = (m: number) => new Vector3(Math.cos((m * Math.PI) / 5), Math.sin((m * Math.PI) / 5), m % 2 ? BELT : -BELT);
const TIPS = [new Vector3(0, 0, POINT), new Vector3(0, 0, -POINT)];
export const VERTICES = [...TIPS, ...Array.from({ length: 10 }, (_, m) => belt(m))];

export interface Face {
  value: number;
  /** Pointe, voisin droit, sommet opposé, voisin gauche, vus de l'extérieur. */
  corners: [Vector3, Vector3, Vector3, Vector3];
  normal: Vector3;
  /** Vers la pointe : le haut du chiffre gravé. */
  up: Vector3;
  right: Vector3;
}

/** Deux faces opposées font toujours 11, comme sur les dés du commerce. */
export const FACES: Face[] = Array.from({ length: 10 }, (_, k) => {
  const top = k < 5, i = k % 5;
  const m = top ? 2 * i : 2 * i + 1;
  const tip = TIPS[top ? 0 : 1], far = belt(m);
  const up = tip.clone().sub(far).normalize();
  const a = belt(m + 1), b = belt(m + 9);
  const normal = a.clone().sub(far).cross(b.clone().sub(far)).normalize();
  if (normal.dot(far) < 0) normal.negate();
  const right = up.clone().cross(normal);
  const [r, l] = a.clone().sub(far).dot(right) > 0 ? [a, b] : [b, a];
  const value = top ? 2 * i + 1 : 10 - 2 * ((i + 3) % 5);
  return { value, corners: [tip, r, far, l] as Face["corners"], normal, up, right };
}).sort((a, b) => a.value - b.value);

export const FACE_LENGTH = FACES[0].corners[0].distanceTo(FACES[0].corners[2]);
/** Distance du centre à une face : hauteur du dé posé. */
export const REST_HEIGHT = FACES[0].normal.dot(FACES[0].corners[0]);

/** Rotation qui pose le dé avec `value` au-dessus, chiffre droit pour qui regarde vers -z. */
export function restingRotation(value: number) {
  const f = FACES[value - 1];
  const local = new Matrix4().makeBasis(f.right, f.up, f.normal);
  const world = new Matrix4().makeBasis(new Vector3(1, 0, 0), new Vector3(0, 0, -1), new Vector3(0, 1, 0));
  return new Quaternion().setFromRotationMatrix(world.multiply(local.transpose()));
}

/** Rangées qui laissent les dés le plus gros possible dans un cadre de proportion `aspect`. */
export function layout(count: number, aspect: number, gap = 2.35) {
  let best = { cols: 1, rows: count, need: Infinity };
  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.ceil(count / cols);
    const need = Math.max((cols * gap) / aspect, rows * gap);
    if (need < best.need) best = { cols, rows, need };
  }
  const spots = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / best.cols);
    const inRow = row === best.rows - 1 ? count - row * best.cols : best.cols;
    return { x: ((i % best.cols) - (inRow - 1) / 2) * gap, z: (row - (best.rows - 1) / 2) * gap, col: i % best.cols, row };
  });
  return { ...best, spots };
}
