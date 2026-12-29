import { BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, MeshPhysicalMaterial, SphereGeometry, Vector2 } from 'three';
import type { IUniform, Material, MeshStandardMaterial, ShaderMaterial } from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Air } from './air';
import { flameMaterial } from './fx';
import type { Depth } from './fx';
import { outdoor } from './ground';

/** Corte del fuselaje. `n`: 2 es una elipse; más alto, más cuadrado. */
type Ring = readonly [z: number, y: number, w: number, h: number, n?: number, x?: number];
const SEG = 32;
/** Piel que une cortes a lo largo del eje Z. */
function loft(rings: readonly Ring[]): BufferGeometry {
  const spots: number[] = [];
  const faces: number[] = [];
  for (const [z, y, w, h, n = 2, x = 0] of rings) for (let i = 0; i < SEG; i++) {
    const a = (i / SEG) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    spots.push(x + w * Math.sign(c) * Math.abs(c) ** (2 / n), y + h * Math.sign(s) * Math.abs(s) ** (2 / n), z);
  }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < SEG; i++) {
    const [a, b] = [r * SEG + i, r * SEG + ((i + 1) % SEG)];
    faces.push(a, b, a + SEG, b, b + SEG, a + SEG);
  }
  for (const [r, flip] of [[0, true], [rings.length - 1, false]] as const) {
    const middle = spots.length / 3;
    const [z, y, , , , x = 0] = rings[r]!;
    spots.push(x, y, z);
    for (let i = 0; i < SEG; i++) {
      const [a, b] = [r * SEG + i, r * SEG + ((i + 1) % SEG)];
      faces.push(...(flip ? [middle, b, a] : [middle, a, b]));
    }
  }
  return close(spots, faces);
}
function close(spots: number[], faces: number[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(spots), 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

/** Borde de ataque (`x`, `y`, `z`), cuerda y grosor de un extremo del ala. */
type Rib = readonly [x: number, y: number, z: number, chord: number, thick: number];
const FOIL = [[0, 0], [0.03, 0.42], [0.12, 0.78], [0.32, 1], [0.6, 0.72], [0.85, 0.26], [1, 0.02]] as const;
/** Ala, timón o alerón: perfil fino con el borde de ataque redondo. */
function wing(ribs: readonly Rib[], upright = false): BufferGeometry {
  const spots: number[] = [];
  const faces: number[] = [];
  const loop = [...FOIL.map(([c, t]) => [c, t] as const), ...FOIL.slice(1, -1).toReversed().map(([c, t]) => [c, -t] as const)];
  for (const [x, y, z, chord, thick] of ribs) for (const [c, t] of loop) spots.push(x + (upright ? (t * thick) / 2 : 0), y + (upright ? 0 : (t * thick) / 2), z + c * chord);
  const n = loop.length;
  const flip = (ribs[1]![0] - ribs[0]![0] >= 0) !== upright;
  const face = (a: number, b: number, c: number) => faces.push(...(flip ? [a, c, b] : [a, b, c]));
  for (let r = 0; r < ribs.length - 1; r++) for (let i = 0; i < n; i++) {
    const [a, b] = [r * n + i, r * n + ((i + 1) % n)];
    face(a, a + n, b);
    face(b, a + n, b + n);
  }
  const tip = (ribs.length - 1) * n;
  for (let i = 1; i < n - 1; i++) face(tip, tip + i + 1, tip + i);
  const geometry = close(spots, faces);
  const sharp = geometry.toNonIndexed();
  sharp.deleteAttribute('normal');
  const merged = mergeVertices(sharp, 1e-4);
  merged.computeVertexNormals();
  return merged;
}
function mirror(geometry: BufferGeometry) {
  const copy = geometry.clone().scale(-1, 1, 1);
  const index = copy.getIndex()!;
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i);
    index.setX(i, index.getX(i + 1));
    index.setX(i + 1, a);
  }
  copy.computeVertexNormals();
  return copy;
}
const both = (geometry: BufferGeometry) => [geometry, mirror(geometry)];
/** Une piezas de distinto origen dejando solo posición y normal. */
export function join(parts: BufferGeometry[]) {
  return mergeGeometries(parts.map((part) => {
    const clean = part.index ? part : mergeVertices(part);
    for (const name of Object.keys(clean.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'color') clean.deleteAttribute(name);
    return clean;
  }))!;
}

interface Shape { skin: BufferGeometry[]; dark: BufferGeometry[]; metal: BufferGeometry[]; glass: BufferGeometry[]; jets: (readonly [x: number, y: number, z: number, r: number])[]; tips: readonly [number, number, number]; racks: (readonly [number, number, number])[] }
export interface Paint { base: string; second: string; accent: string; pattern: number; rough?: number }

const nozzle = (x: number, y: number, z: number, r: number) => new LatheGeometry([[1, 0], [1.02, 0.25], [0.9, 0.85], [0.74, 1.25], [0.68, 1.25], [0.62, 0.7], [0.7, 0.1], [0, 0.1]].map(([a, b]) => new Vector2(a! * r, b! * r)), 28).rotateX(Math.PI / 2).translate(x, y, z);
/** Cabina: burbuja de cristal con sus arcos. */
const canopy = (z: number, y: number, length: number, w: number, h: number): BufferGeometry => loft([0, 0.06, 0.16, 0.3, 0.45, 0.62, 0.8, 0.93, 1].map((t) => {
  const k = Math.sqrt(Math.max(0.0004, 1 - ((t - 0.4) / (t < 0.4 ? 0.4 : 0.6)) ** 2));
  return [z + t * length, y, w * (0.25 + 0.75 * k), h * k, 2.1] as const;
}));
const bow = (z: number, y: number, w: number, h: number) => loft([[z - 0.04, y, w, h], [z + 0.04, y, w, h]]);

const SHAPES: Record<string, () => Shape> = {
  /** Delta con aletas delanteras y un motor. */
  vencejo: () => ({
    skin: [
      loft([[-8.6, -0.12, 0.02, 0.02], [-8.2, -0.12, 0.12, 0.12], [-7.2, -0.08, 0.33, 0.32], [-6, 0, 0.52, 0.52], [-4.6, 0.06, 0.66, 0.68, 2.2], [-3, 0.08, 0.76, 0.8, 2.4], [-1, 0.06, 0.92, 0.86, 2.7], [1.5, 0.04, 1.02, 0.84, 2.7], [4, 0.04, 0.96, 0.8, 2.5], [6, 0.04, 0.8, 0.76, 2.2], [7.1, 0.04, 0.7, 0.7]]),
      loft([[-2.4, 0.86, 0.3, 0.05], [-1.4, 0.84, 0.42, 0.24], [1, 0.76, 0.4, 0.26], [4.4, 0.7, 0.26, 0.18], [6.2, 0.66, 0.1, 0.06]]),
      ...both(loft([[-2.9, -0.2, 0.3, 0.44, 4, 1.02], [-2, -0.2, 0.36, 0.5, 4, 1.02], [0, -0.16, 0.4, 0.52, 3.4, 0.96], [2.6, -0.1, 0.32, 0.44, 3, 0.86], [4.6, 0, 0.1, 0.2, 2, 0.78]])),
      ...both(wing([[0.8, -0.18, -1.5, 7.3, 0.36], [2.1, -0.2, 1.05, 4.65, 0.22], [5.15, -0.26, 4.5, 1.15, 0.07]])),
      ...both(wing([[0.6, 0.34, -4.4, 1.65, 0.13], [2.5, 0.52, -3.05, 0.62, 0.04]])),
      wing([[0, 0.62, 2.1, 4.6, 0.24], [0, 1.5, 3.7, 3.05, 0.16], [0, 3.55, 5.75, 1.35, 0.07]], true),
    ],
    dark: both(loft([[-2.94, -0.2, 0.25, 0.38, 4, 1.03], [-2.6, -0.2, 0.25, 0.38, 4, 1.03]])),
    metal: [nozzle(0, 0.04, 7, 0.68), bow(-4.86, 0.5, 0.47, 0.45)],
    glass: [canopy(-6, 0.44, 3.9, 0.46, 0.58)],
    jets: [[0, 0.04, 7.8, 0.5]], tips: [5.15, -0.26, 5.4], racks: [[2.5, -0.55, 2.2], [3.6, -0.55, 3.2]],
  }),
  /** Dos motores y dos derivas inclinadas. */
  alcaudon: () => ({
    skin: [
      loft([[-9, -0.05, 0.02, 0.02], [-8.4, -0.05, 0.18, 0.16], [-7.2, 0, 0.42, 0.38], [-5.8, 0.08, 0.62, 0.56], [-4, 0.12, 0.78, 0.72, 2.3], [-2, 0.1, 0.98, 0.76, 2.6], [1, 0.06, 1.2, 0.68, 2.8], [4, 0.02, 1.3, 0.55, 3], [6.2, 0, 1.2, 0.36, 3], [7.4, 0, 0.7, 0.14, 2.6]]),
      ...both(loft([[-2.5, -0.22, 0.42, 0.5, 4.5, 1.32], [-1.4, -0.24, 0.5, 0.56, 4.5, 1.3], [1.4, -0.18, 0.62, 0.6, 3.4, 1.18], [4.6, -0.06, 0.66, 0.64, 2.5, 1.04], [6.8, 0, 0.6, 0.6, 2, 1]])),
      ...both(wing([[0.75, 0.16, -4.8, 3.4, 0.14], [1.5, 0.08, -2, 6.8, 0.3], [1.9, 0.06, -0.7, 5.6, 0.3], [5.7, -0.04, 2.7, 1.7, 0.08]])),
      ...both(wing([[1.35, -0.04, 5.1, 2.6, 0.18], [3.5, -0.1, 7, 1.15, 0.05]])),
      ...both(wing([[1.35, 0.42, 3.4, 3.2, 0.2], [2.35, 3, 5.5, 1.45, 0.06]], true)),
    ],
    dark: both(loft([[-2.54, -0.22, 0.36, 0.43, 4.5, 1.33], [-2.2, -0.22, 0.36, 0.43, 4.5, 1.33]])),
    metal: [...both(nozzle(1, 0, 6.75, 0.58)), bow(-5.2, 0.56, 0.5, 0.46)],
    glass: [canopy(-6.5, 0.5, 4.1, 0.5, 0.6)],
    jets: [[1, 0, 7.45, 0.42], [-1, 0, 7.45, 0.42]], tips: [5.7, -0.04, 4.2], racks: [[2.7, -0.4, 1.2], [3.9, -0.42, 2.2]],
  }),
  /** Ligero, ala en flecha y deriva alta: el de las exhibiciones. */
  cernicalo: () => ({
    skin: [
      loft([[-6.9, -0.04, 0.02, 0.02], [-6.4, -0.04, 0.16, 0.15], [-5.4, 0, 0.36, 0.34], [-4, 0.08, 0.54, 0.56], [-2.2, 0.1, 0.68, 0.7, 2.2], [0, 0.06, 0.8, 0.68, 2.5], [2.6, 0.04, 0.74, 0.62, 2.4], [5, 0.04, 0.56, 0.54], [5.9, 0.04, 0.5, 0.5]]),
      ...both(loft([[-1.9, 0.02, 0.24, 0.34, 3.4, 0.84], [-1, 0.02, 0.32, 0.42, 3.2, 0.82], [1.4, 0, 0.28, 0.38, 2.8, 0.74], [3.4, 0.02, 0.1, 0.18, 2, 0.62]])),
      loft([[-2.2, 0.76, 0.2, 0.05], [-1, 0.72, 0.3, 0.2], [2, 0.58, 0.24, 0.18], [4.6, 0.5, 0.1, 0.08]]),
      ...both(wing([[0.6, -0.1, -2.9, 2.4, 0.1], [1.1, -0.12, -0.9, 3.7, 0.26], [4.5, -0.2, 1.7, 1.45, 0.08]])),
      ...both(wing([[0.45, 0.04, 3.9, 1.9, 0.14], [2.15, -0.08, 5.1, 0.9, 0.05]])),
      wing([[0, 0.5, 2.3, 3.3, 0.18], [0, 2.8, 4.7, 1.25, 0.06]], true),
    ],
    dark: both(loft([[-1.94, 0.02, 0.19, 0.28, 3.4, 0.85], [-1.6, 0.02, 0.19, 0.28, 3.4, 0.85]])),
    metal: [nozzle(0, 0.04, 5.85, 0.48), bow(-3.2, 0.5, 0.42, 0.44)],
    glass: [canopy(-4.9, 0.42, 4.3, 0.44, 0.56)],
    jets: [[0, 0.04, 6.4, 0.36]], tips: [4.5, -0.2, 3.1], racks: [[2.1, -0.42, 0.8], [3.1, -0.44, 1.5]],
  }),
  /** Alas hacia delante. */
  milano: () => ({
    skin: [
      loft([[-8.8, -0.1, 0.02, 0.02], [-8.2, -0.1, 0.17, 0.14], [-7, -0.04, 0.44, 0.36], [-5.6, 0.04, 0.66, 0.54, 2.2], [-4, 0.08, 0.86, 0.7, 2.4], [-2, 0.08, 1.08, 0.74, 2.8], [1, 0.04, 1.3, 0.66, 3], [4.4, 0, 1.36, 0.54, 3], [6.8, 0, 1.18, 0.4, 3], [7.4, 0, 1.06, 0.3, 3]]),
      ...both(loft([[-3, -0.3, 0.46, 0.4, 5, 1.16], [-1.8, -0.3, 0.54, 0.46, 5, 1.16], [2, -0.2, 0.6, 0.5, 3.4, 1], [5.4, -0.06, 0.6, 0.52, 2.4, 0.86], [7, 0, 0.54, 0.52, 2, 0.84]])),
      ...both(wing([[1, 0, 1.6, 5, 0.32], [2.2, 0, 1.5, 3.8, 0.24], [5.9, 0.04, -0.6, 1.5, 0.07]])),
      ...both(wing([[0.8, 0.26, -4.6, 2.2, 0.16], [2.7, 0.34, -2.9, 0.95, 0.05]])),
      ...both(wing([[1.1, 0.4, 3.6, 3.3, 0.2], [1.75, 2.75, 5.9, 1.4, 0.06]], true)),
    ],
    dark: both(loft([[-3.04, -0.3, 0.4, 0.33, 5, 1.17], [-2.7, -0.3, 0.4, 0.33, 5, 1.17]])),
    metal: [...both(nozzle(0.84, 0, 6.95, 0.54)), bow(-5, 0.5, 0.5, 0.42)],
    glass: [canopy(-6.3, 0.44, 4, 0.5, 0.58)],
    jets: [[0.84, 0, 7.6, 0.4], [-0.84, 0, 7.6, 0.4]], tips: [5.9, 0.04, 0.8], racks: [[2.8, -0.4, 2], [3.9, -0.38, 1.4]],
  }),
  /** Facetado y sin nada que sobresalga. */
  azabache: () => ({
    skin: [
      loft([[-8.6, -0.06, 0.03, 0.02], [-7, 0, 0.55, 0.3, 1.5], [-5.2, 0.08, 0.95, 0.56, 1.5], [-3, 0.1, 1.35, 0.7, 1.55], [0, 0.06, 1.75, 0.66, 1.6], [3.6, 0, 1.8, 0.5, 1.6], [6.4, 0, 1.4, 0.3, 1.7], [7.4, 0, 1.1, 0.2, 2]]),
      ...both(wing([[0.7, 0, -5.6, 11.6, 0.3], [1.8, -0.02, -2.6, 8.2, 0.34], [5.5, -0.06, 3.4, 1.8, 0.07]])),
      ...both(wing([[1.45, 0.2, 4, 2.7, 0.16], [2.9, 1.95, 6, 1.35, 0.05]], true)),
    ],
    dark: both(loft([[-2.7, 0.42, 0.34, 0.14, 4, 1], [-2, 0.44, 0.38, 0.16, 4, 1]])),
    metal: both(loft([[6.9, 0, 0.42, 0.24, 5, 0.6], [7.7, 0, 0.42, 0.2, 5, 0.6]])),
    glass: [canopy(-6.1, 0.38, 3.7, 0.5, 0.52)],
    jets: [[0.6, 0, 7.7, 0.28], [-0.6, 0, 7.7, 0.28]], tips: [5.5, -0.06, 5], racks: [[2.4, -0.42, 1.4], [3.3, -0.4, 2.4]],
  }),
  /** Grande y con doble delta. */
  quebrantahuesos: () => ({
    skin: [
      loft([[-10.4, -0.1, 0.02, 0.02], [-9.6, -0.1, 0.2, 0.18], [-8.2, -0.04, 0.46, 0.42], [-6.4, 0.04, 0.68, 0.64], [-4, 0.08, 0.82, 0.82, 2.2], [-1, 0.06, 1.1, 0.84, 2.6], [2.4, 0.02, 1.36, 0.72, 2.9], [6, 0, 1.4, 0.56, 3], [8.4, 0, 1.2, 0.34, 3]]),
      loft([[-3.4, 0.86, 0.3, 0.06], [-2, 0.86, 0.46, 0.28], [2, 0.7, 0.44, 0.26], [6, 0.5, 0.2, 0.12]]),
      ...both(loft([[-2.8, -0.3, 0.5, 0.62, 5, 1.4], [-1.4, -0.32, 0.6, 0.68, 5, 1.4], [2.4, -0.22, 0.7, 0.7, 3.2, 1.26], [6, -0.04, 0.74, 0.74, 2.2, 1.14], [8, 0, 0.68, 0.68, 2, 1.12]])),
      ...both(wing([[0.8, 0.06, -6.6, 13.6, 0.16], [1.8, 0, -1.8, 9, 0.4], [2.7, -0.04, 0.9, 6.4, 0.34], [6.8, -0.14, 5.4, 1.7, 0.08]])),
      wing([[0, 0.5, 3.4, 5, 0.3], [0, 1.6, 4.6, 3.8, 0.2], [0, 4.1, 7.3, 1.6, 0.08]], true),
    ],
    dark: both(loft([[-2.84, -0.3, 0.43, 0.54, 5, 1.41], [-2.4, -0.3, 0.43, 0.54, 5, 1.41]])),
    metal: [...both(nozzle(1.12, 0, 7.95, 0.68)), bow(-6, 0.56, 0.52, 0.5)],
    glass: [canopy(-7.4, 0.5, 4.6, 0.52, 0.64)],
    jets: [[1.12, 0, 8.75, 0.5], [-1.12, 0, 8.75, 0.5]], tips: [6.8, -0.14, 7], racks: [[3, -0.5, 2.6], [4.4, -0.5, 4]],
  }),
  /** Bombardero: un ala que vuela. */
  buitre: () => ({
    skin: [
      loft([[-11, 0, 0.05, 0.03], [-9, 0.1, 1.2, 0.5], [-6, 0.3, 2.4, 1.2, 2.2], [-1, 0.4, 3.2, 1.7, 2.3], [5, 0.2, 2.8, 1.2, 2.3], [9, 0, 1.4, 0.3]]),
      ...both(loft([[-4.4, 0.9, 1, 0.5, 4, 5], [-2, 0.9, 1.3, 0.9, 3, 5], [3, 0.6, 1.2, 0.7, 2.6, 5], [6.8, 0.3, 0.7, 0.3, 2.4, 5]])),
      ...both(wing([[1, 0.1, -9, 17.6, 1.6], [6, 0.1, -4.4, 11.4, 1.3], [21, 0.6, 8.6, 3, 0.2]])),
    ],
    dark: both(loft([[-4.5, 0.9, 0.86, 0.4, 4, 5], [-4, 0.9, 0.86, 0.4, 4, 5]])),
    metal: both(loft([[6.4, 0.3, 0.7, 0.3, 4, 5], [7.8, 0.3, 0.66, 0.24, 4, 5]])),
    glass: [canopy(-8.8, 0.62, 3, 0.9, 0.6)],
    jets: [[5, 0.3, 7.8, 0.5], [-5, 0.3, 7.8, 0.5]], tips: [21, 0.6, 11], racks: [],
  }),
  /** Dron de reconocimiento. */
  dron: () => ({
    skin: [
      loft([[-5, 0.1, 0.05, 0.05], [-4.4, 0.1, 0.5, 0.45], [-3, 0.1, 0.62, 0.6], [0, 0, 0.5, 0.45], [4, 0, 0.36, 0.34], [5, 0, 0.3, 0.28]]),
      ...both(wing([[0.3, 0.1, -1, 1.8, 0.24], [8.4, 0.5, 0.2, 0.8, 0.08]])),
      ...both(wing([[0.2, 0.1, 3.6, 1.4, 0.12], [1.9, 1.5, 4.5, 0.8, 0.05]])),
    ],
    dark: [new SphereGeometry(0.34, 16, 10).translate(0, -0.52, -3.4)],
    metal: [nozzle(0, 0, 4.9, 0.28)], glass: [], jets: [[0, 0, 5.3, 0.2]], tips: [8.4, 0.5, 1], racks: [],
  }),
};
export type JetKind = keyof typeof SHAPES;

/** Chapa pintada: paneles, remaches, desgaste y la marca del escuadrón en la deriva. */
function plating(air: Air, paint: Paint, ego: boolean): MeshStandardMaterial {
  const uniforms: Record<string, IUniform> = { uBase: { value: new Color(paint.base) }, uSecond: { value: new Color(paint.second) }, uAccent: { value: new Color(paint.accent) } };
  return outdoor(air, { roughness: paint.rough ?? 0.42, metalness: 0.25 }, {
    ego, uniforms,
    vertexHead: 'varying vec3 vPart, vWay;',
    place: 'vPart = position; vWay = normal;',
    head: /* glsl */`
      varying vec3 vPart, vWay; uniform vec3 uBase, uSecond, uAccent;
      #define PATTERN ${paint.pattern}
      float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float line(float v, float w) { float f = fwidth(v); return (1. - smoothstep(w, w + f, abs(v))) * clamp(w / f * 1.6, .0, 1.); }`,
    color: /* glsl */`
      vec3 q = vPart, side = vec3(abs(q.x), q.y, q.z);
      vec4 blot = texture2D(uWeather, q.zx * .021 + q.y * .013 + .2), dirt = texture2D(uWeather, vec2(q.z * .05, (abs(q.x) + q.y * .7) * .24));
      vec3 coat = uBase;
      #if PATTERN == 0
        coat = mix(uBase, uSecond, smoothstep(.485, .515, blot.b + .04 * vWay.y));
      #elif PATTERN == 1
        float z1 = q.z + side.x * .9 + sin(side.x * 2.) * .15; coat = mix(uBase, uSecond, smoothstep(-.02, .02, sin(z1 * .92) - .25));
      #elif PATTERN == 2
        coat = mix(uBase, uSecond, smoothstep(-.03, .03, q.z * .16 - side.x * .32 + .15 - abs(vWay.y) * .1));
      #elif PATTERN == 3
        vec2 cell = floor(vec2(q.z + side.x * .6, side.x * 1.2 - q.z * .35) * .95); coat = mix(uBase, uSecond, step(.52, rnd(cell)) * .9);
      #else
        coat = mix(uBase, uSecond, smoothstep(.2, -.35, vWay.y));
      #endif
      bool fin = abs(vWay.x) > .75 && q.y > .75 && q.z > 1.5;
      float trim = smoothstep(.02, 0., abs(q.z + side.x * .78 - 6.1) - .1) * step(1.2, side.x) * step(.4, abs(vWay.y));
      if (fin) {
        float bar = q.z * .55 - q.y;
        float mark = step(abs(fract(bar * 1.6) - .5), .17) * step(1.35, q.y) * step(q.y, 2.35) * step(abs(bar - .55), .92);
        coat = mix(coat, uAccent, max(mark, step(2.55, q.y) * step(q.y, 2.72)));
      }
      coat = mix(coat, uAccent, trim);
      coat = mix(coat, vec3(.075, .08, .085), smoothstep(-7.02, -7.06, q.z) * step(side.x, .8));
      bool plate = side.x > 1.45 && abs(vWay.y) > .4;
      float seams = plate ? max(line(fract(side.x * .92) - .5, .011), max(line(fract((q.z - side.x * .55) * .46) - .5, .006), 0.)) : max(line(fract(q.z * .72 + .2) - .5, .008), max(line(q.y - .12, .012), line(side.x - .42, .012) * step(.3, abs(vWay.y))));
      vec2 rivet = (plate ? vec2(side.x * .92, q.z) : vec2(q.z * .72 + .2, q.y + q.x)) * vec2(1., 1.);
      float dots = smoothstep(.05, .02, length(vec2(abs(fract(rivet.x) - .5) - .06, (fract(rivet.y * 7.) - .5) / 7.))) * smoothstep(.03, .008, fwidth(rivet.y));
      coat *= 1. - .5 * seams - .2 * dots;
      coat *= .84 + .32 * dirt.b;
      coat = mix(coat, coat * .55, smoothstep(4.8, 7.4, q.z) * step(side.x, 1.7) * .7);
      float worn = smoothstep(.66, .74, dirt.b) * smoothstep(.55, .62, blot.b);
      coat = mix(coat, vec3(.45), worn * .35);
      diffuseColor.rgb = coat;`,
    rough: 'roughnessFactor = clamp(roughness * (.75 + .6 * dirt.b) + seams * .25, .12, 1.);',
    metal: 'metalnessFactor = mix(metalness, .8, worn * .5);',
  }, (p) => new MeshPhysicalMaterial({ ...p, clearcoat: 0.25, clearcoatRoughness: 0.35 }));
}

/** Misil: cuerpo, ojiva y aletas. */
export function missileGeometry(scale = 1) {
  const fins = [0, 1, 2, 3].flatMap((i) => [new BoxGeometry(0.62, 0.02, 0.34).translate(0, 0, 1.25).rotateZ((i * Math.PI) / 2), new BoxGeometry(0.44, 0.02, 0.2).translate(0, 0, -0.75).rotateZ((i * Math.PI) / 2)]);
  return join([new CylinderGeometry(0.085, 0.085, 2.7, 12).rotateX(Math.PI / 2), new ConeGeometry(0.085, 0.42, 12).rotateX(-Math.PI / 2).translate(0, 0, -1.55), ...fins]).scale(scale, scale, scale);
}

export interface Jet { group: Group; heat: IUniform<number>; flames: Group; tips: readonly [number, number, number]; racks: Mesh[]; exhaust: Shape['jets'] }
const shapes = new Map<string, Shape & { ready: { skin: BufferGeometry; dark: BufferGeometry; metal: BufferGeometry; glass: BufferGeometry | null } }>();

/** Avión completo. `ego`: el de quien juega, que no se desenfoca. */
export function buildJet(kind: string, paint: Paint, air: Air, depth: Depth, ego = false): Jet {
  let shape = shapes.get(kind);
  if (!shape) {
    const made = SHAPES[kind]!();
    shape = { ...made, ready: { skin: join(made.skin), dark: join(made.dark), metal: join(made.metal), glass: made.glass.length ? join(made.glass) : null } };
    shapes.set(kind, shape);
  }
  const group = new Group();
  const flames = new Group();
  const heat = { value: 0.4 };
  const add = (geometry: BufferGeometry, material: Material) => {
    const mesh = new Mesh(geometry.clone(), material);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  add(shape.ready.skin, plating(air, paint, ego));
  add(shape.ready.dark, outdoor(air, { color: '#050506', roughness: 0.9 }, { ego }));
  add(shape.ready.metal, outdoor(air, { color: '#4a4642', roughness: 0.38, metalness: 0.9, side: 2 }, { ego }));
  if (shape.ready.glass) add(shape.ready.glass, outdoor(air, { color: '#0b0d0e', roughness: 0.05, metalness: 0.35 }, { ego }, (p) => new MeshPhysicalMaterial({ ...p, clearcoat: 1, clearcoatRoughness: 0.03 })));
  const racks: Mesh[] = [];
  if (shape.racks.length && ego) {
    const white = outdoor(air, { color: '#c9cbc8', roughness: 0.5 }, { ego });
    const body = missileGeometry(1.1);
    for (const [x, y, z] of shape.racks) for (const side of [-1, 1]) {
      const mesh = new Mesh(body, white);
      mesh.position.set(x * side, y, z);
      mesh.castShadow = true;
      group.add(mesh);
      racks.push(mesh);
    }
  }
  const fire: ShaderMaterial = flameMaterial(depth, heat, air);
  for (const [x, y, z, r] of shape.jets) {
    const cone = new Mesh(new CylinderGeometry(r * 0.12, r, 7.5 * Math.sqrt(r * 2), 20, 12, true).rotateX(Math.PI / 2).translate(0, 0, 3.75 * Math.sqrt(r * 2)), fire);
    cone.position.set(x, y, z);
    cone.frustumCulled = false;
    flames.add(cone);
  }
  return { group, heat, flames, tips: shape.tips, racks, exhaust: shape.jets };
}

const tinted = (geometry: BufferGeometry, css: string) => {
  const color = new Color(css);
  const clean = geometry.index ? geometry : mergeVertices(geometry);
  clean.setAttribute('color', new BufferAttribute(new Float32Array(Array.from({ length: clean.getAttribute('position').count }, () => [color.r, color.g, color.b]).flat()), 3));
  return clean;
};
const box = (w: number, h: number, d: number, x: number, y: number, z: number, css: string, tilt = 0) => tinted(new BoxGeometry(w, h, d).rotateX(tilt).translate(x, y, z), css);
const tube = (r0: number, r1: number, h: number, x: number, y: number, z: number, css: string, tilt = 0) => tinted(new CylinderGeometry(r0, r1, h, 18).rotateX(tilt).translate(x, y, z), css);
const [OLIVE, DARK, SAND, STEEL, DECK, RED] = ['#3b4130', '#17191a', '#776a50', '#6d7578', '#3d4245', '#7c1c12'];

/** Objetivos de tierra y mar. */
const SITES: Record<string, () => BufferGeometry> = {
  radar: () => join([
    tube(9, 10, 2, 0, 1, 0, '#8d8a80'), box(9, 5, 7, 0, 4.5, 0, SAND), box(3, 2.6, 0.2, 0, 3.4, 3.55, DARK), tube(1.1, 1.6, 7, 0, 10, 0, STEEL),
    tinted(new SphereGeometry(8, 28, 10, 0, Math.PI * 2, 0, 0.75).rotateX(Math.PI / 2 - 0.25 + Math.PI).translate(0, 16.5, 7), '#a7aaa5'), tube(0.2, 0.2, 7, 0, 16.4, -2.6, DARK, Math.PI / 2),
    box(5, 3, 9, 13, 1.7, 4, OLIVE), box(4.6, 2.4, 3, 13, 1.6, -2.4, OLIVE), ...[-9, -4, 4, 9].map((x) => box(0.4, 3.4, 0.4, x, 1.7, 14, STEEL)), box(20, 0.2, 0.2, 0, 3, 14, STEEL),
  ]),
  aa: () => join([
    tube(7, 8, 1.6, 0, 0.8, 0, '#8d8a80'), box(4, 2, 6.5, 0, 2.4, 0, OLIVE), tube(1.9, 2.2, 1.6, 0, 4, 0, OLIVE), box(2.6, 1.6, 2.6, 0, 5, 0.2, OLIVE),
    tube(0.16, 0.2, 7, 0.7, 7.4, -2.6, DARK, -0.9), tube(0.16, 0.2, 7, -0.7, 7.4, -2.6, DARK, -0.9), ...[-1, 1].flatMap((s) => [-2.2, 0, 2.2].map((z) => tinted(new CylinderGeometry(0.8, 0.8, 0.6, 14).rotateZ(Math.PI / 2).translate(s * 2.1, 0.9, z), DARK))),
  ]),
  sam: () => join([
    box(3.4, 1, 11, 0, 1.6, 0, OLIVE), box(3.2, 2.4, 2.6, 0, 2.6, -4.6, OLIVE), box(3, 0.9, 0.1, 0, 3.2, -5.95, DARK),
    ...[-1, 1].flatMap((s) => [0, 1].map((k) => tube(0.6, 0.6, 8, s * 0.8, 4.6 + k * 1.35, 0.6, SAND, Math.PI / 2 - 0.55))),
    ...[-1, 1].flatMap((s) => [-4.4, -2.6, 2, 3.8].map((z) => tinted(new CylinderGeometry(0.85, 0.85, 0.7, 16).rotateZ(Math.PI / 2).translate(s * 1.7, 0.85, z), DARK))),
  ]),
  barco: () => join([
    tinted(loft([[-62, 6.4, 0.2, 1.6, 2.4], [-52, 3.6, 3.4, 4.6, 3], [-34, 2.6, 6.6, 5.2, 4], [0, 2.4, 7.8, 5.2, 5], [40, 2.4, 7.4, 5, 5], [58, 2.6, 6.4, 4.6, 5]]), STEEL), box(13.4, 0.3, 92, 0, 7.7, 10, DECK),
    tinted(loft([[-61.5, 0.4, 0.3, 1], [-34, 0.2, 6.75, 1.2, 4], [0, 0.2, 7.95, 1.2, 5], [58, 0.2, 6.55, 1.2, 5]]), RED),
    box(11, 7, 20, 0, 11, -12, STEEL), box(9, 5, 11, 0, 17, -14, STEEL), box(9.2, 1.2, 0.3, 0, 18, -19.6, DARK), box(7, 9, 9, 0, 12, 10, STEEL), box(3.4, 4, 5, 0, 18, 10, DARK),
    tube(0.5, 1.4, 20, 0, 28, -11, STEEL), box(9, 0.5, 0.5, 0, 33, -11, STEEL), box(5, 3, 0.5, 0, 30, -11.6, DECK), box(10, 6, 14, 0, 10.6, 28, STEEL), tube(2, 2.4, 3, 0, 9.2, -34, STEEL), tube(0.3, 0.4, 10, 0, 11.4, -40, DARK, -1.35),
    box(7, 2.4, 6, 0, 8.9, -25, DECK), tinted(new SphereGeometry(2.4, 16, 10).translate(0, 16, 28), '#a7aaa5'),
  ]),
};
const sites = new Map<string, BufferGeometry>();
export function buildSite(kind: string, air: Air): Group {
  let geometry = sites.get(kind);
  if (!geometry) sites.set(kind, (geometry = SITES[kind]!()));
  const group = new Group();
  const flat = geometry.toNonIndexed();
  if (kind !== 'barco') flat.computeVertexNormals();
  const mesh = new Mesh(flat, outdoor(air, { vertexColors: true, roughness: 0.75, metalness: 0.15 }, { color: 'diffuseColor.rgb *= .75 + .5 * texture2D(uWeather, vWorld.xz * .013 + vWorld.y * .021).b;' }));
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return group;
}
