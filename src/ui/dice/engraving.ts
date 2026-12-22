import { BufferGeometry, CanvasTexture, Float32BufferAttribute, SRGBColorSpace } from "three";
import { RUNES, SPHERES } from "../runes";
import { FACE_LENGTH, FACES } from "./d10";

const CELL = 512;
/** Une case de texture couvre cette longueur de face, marge comprise. */
const SPAN = FACE_LENGTH * 1.08;
const px = CELL / SPAN;
/** Une rune par Sphère, et le sceau pour le dix. */
const MARKS = [...SPHERES, "sceau"] as const;

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
};

/** Repère d'une face : x vers la droite du chiffre, y vers la pointe, origine au sommet opposé. */
const flat = (k: number) => {
  const f = FACES[k], far = f.corners[2];
  return f.corners.map((c) => [c.clone().sub(far).dot(f.right), c.clone().sub(far).dot(f.up)] as const);
};

function drawFace(ctx: CanvasRenderingContext2D, k: number, ink: string) {
  const y = (v: number) => CELL - (v + SPAN * 0.04) * px;
  const kite = flat(k);
  const center = [0, FACE_LENGTH * 0.36];
  for (const [inset, width] of [[0.93, 5], [0.86, 2]]) {
    ctx.beginPath();
    kite.forEach(([a, b], i) => {
      const p = [CELL / 2 + (a - center[0]) * inset * px, y(center[1] + (b - center[1]) * inset)] as const;
      if (i) ctx.lineTo(...p);
      else ctx.moveTo(...p);
    });
    ctx.closePath();
    ctx.strokeStyle = ink;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  const value = String(k + 1);
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `${value.length > 1 ? 170 : 196}px "IM Fell English SC", Georgia, serif`;
  const box = ctx.measureText(value);
  ctx.fillText(value, CELL / 2, y(FACE_LENGTH * 0.33) + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2);
  const size = 96;
  ctx.save();
  ctx.translate(CELL / 2 - size / 2, y(FACE_LENGTH * 0.65) - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.5;
  ctx.stroke(new Path2D(RUNES[MARKS[k]]));
  ctx.restore();
}

/** Les dix faces sur une planche : la couleur, et le masque de l'or (métal et lueur). */
async function engrave() {
  await document.fonts.load('200px "IM Fell English SC"', "0123456789").catch(() => {});
  const [color, c] = canvas(CELL * 5, CELL * 2);
  const [mask, m] = canvas(CELL * 5, CELL * 2);
  m.fillStyle = "#000";
  m.fillRect(0, 0, mask.width, mask.height);
  for (let k = 0; k < 10; k++) {
    const at = [(k % 5) * CELL, Math.floor(k / 5) * CELL] as const;
    for (const ctx of [c, m]) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(...at, CELL, CELL);
      ctx.clip();
      ctx.translate(...at);
    }
    const night = c.createRadialGradient(CELL * 0.4, CELL * 0.55, 10, CELL / 2, CELL / 2, CELL * 0.75);
    night.addColorStop(0, "#2c3f86");
    night.addColorStop(0.55, "#17215a");
    night.addColorStop(1, "#0b1030");
    c.fillStyle = night;
    c.fillRect(0, 0, CELL, CELL);
    // poussière d'étoiles prise dans la pierre
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(200, 216, 255, ${0.1 + Math.random() * 0.4})`;
      c.beginPath();
      c.arc(Math.random() * CELL, Math.random() * CELL, 0.5 + Math.random() * 1.7, 0, 7);
      c.fill();
    }
    drawFace(c, k, "#f0d79a");
    drawFace(m, k, "#fff");
    c.restore();
    m.restore();
  }
  const texture = (source: HTMLCanvasElement) => {
    const t = new CanvasTexture(source);
    t.anisotropy = 8;
    return t;
  };
  const map = texture(color);
  map.colorSpace = SRGBColorSpace;
  return { map, mask: texture(mask), circle: circle(), glow: glow(), geometry: geometry() };
}

function geometry() {
  const position: number[] = [], normal: number[] = [], uv: number[] = [];
  FACES.forEach((f, k) => {
    const points = flat(k);
    for (const i of [0, 2, 1, 0, 3, 2]) {
      position.push(...f.corners[i].toArray());
      normal.push(...f.normal.toArray());
      const [a, b] = points[i];
      uv.push(((k % 5) + 0.5 + a / SPAN) / 5, 1 - (Math.floor(k / 5) + 1 - (b / SPAN + 0.04)) / 2);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new Float32BufferAttribute(normal, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  return g;
}

/** Cercle de mage tracé au sol : les neuf Sphères autour d'une étoile à neuf branches. */
function circle() {
  const [el, ctx] = canvas(1024, 1024);
  ctx.translate(512, 512);
  ctx.strokeStyle = "#fff";
  const ring = (r: number, w: number) => {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  };
  [[500, 3], [488, 1.5], [392, 2], [384, 1]].forEach(([r, w]) => ring(r, w));
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI * 2) / 9, b = a + (Math.PI * 2 * 4) / 9;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 384, Math.sin(a) * 384);
    ctx.lineTo(Math.cos(b) * 384, Math.sin(b) * 384);
    ctx.stroke();
    ctx.save();
    ctx.rotate(a);
    ctx.translate(440, 0);
    ctx.rotate(Math.PI / 2);
    ctx.scale(2.7, 2.7);
    ctx.translate(-12, -12);
    ctx.stroke(new Path2D(RUNES[SPHERES[i]]));
    ctx.restore();
  }
  for (let i = 0; i < 72; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 36);
    ctx.beginPath();
    ctx.moveTo(488, 0);
    ctx.lineTo(i % 8 ? 479 : 470, 0);
    ctx.stroke();
    ctx.restore();
  }
  const t = new CanvasTexture(el);
  t.anisotropy = 8;
  return t;
}

function glow() {
  const [el, ctx] = canvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,.38)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new CanvasTexture(el);
}

let ready: ReturnType<typeof engrave> | undefined;
/** Gravées une fois par visite, dès l'ouverture de la fenêtre des dés. */
export const engraving = () => (ready ??= engrave());
