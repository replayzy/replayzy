import { BufferAttribute, BufferGeometry } from 'three';
import { clamp } from '../math';
import type { Triple } from './model';

/** Distancia a una superficie: negativa por dentro. */
export type Field = (x: number, y: number, z: number) => number;

/** Elipsoide. */
export const egg = ([a, b, c]: Triple, [r, s, t]: Triple): Field => (x, y, z) => {
  const [px, py, pz] = [(x - a) / r, (y - b) / s, (z - c) / t];
  const long = Math.sqrt(px * px + py * py + pz * pz);
  return (long * (long - 1)) / (Math.sqrt((px / r) ** 2 + (py / s) ** 2 + (pz / t) ** 2) || 1e-6);
};
/** Tramo redondo de `a` a `b`, que puede cambiar de grueso. */
export const tube = (a: Triple, b: Triple, ra: number, rb = ra): Field => {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const size = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => {
    const [px, py, pz] = [x - a[0], y - a[1], z - a[2]];
    const t = clamp((px * dx + py * dy + pz * dz) / size, 0, 1);
    return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - ra - (rb - ra) * t;
  };
};
/** Caja de cantos redondos. */
export const brick = ([a, b, c]: Triple, [w, h, d]: Triple, soft: number): Field => (x, y, z) => {
  const [px, py, pz] = [Math.abs(x - a) - w + soft, Math.abs(y - b) - h + soft, Math.abs(z - c) - d + soft];
  return Math.hypot(Math.max(px, 0), Math.max(py, 0), Math.max(pz, 0)) + Math.min(Math.max(px, py, pz), 0) - soft;
};
/** Suma que funde las formas en una curva de radio `k`; con `k` negativo, las recorta. */
export const blendMin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const blendMax = (a: number, b: number, k: number) => -blendMin(-a, -b, k);
export const melt = (k: number, ...fields: Field[]): Field => (x, y, z) => {
  let d = fields[0]!(x, y, z);
  for (let i = 1; i < fields.length; i++) d = blendMin(d, fields[i]!(x, y, z), k);
  return d;
};

const made = new Map<string, BufferGeometry>();
const waiting = new Map<string, Generator<void, BufferGeometry>>();
let later = false;
/** Convierte el campo en una malla continua, sin costuras. Se hace una vez y se guarda. */
export function sculpt(name: string, field: Field, low: Triple, high: Triple, step: number): BufferGeometry {
  const known = made.get(name);
  if (known) return known;
  const work = waiting.get(name) ?? carve(field, low, high, step);
  if (later) {
    waiting.set(name, work);
    return new BufferGeometry();
  }
  let turn = work.next();
  while (!turn.done) turn = work.next();
  waiting.delete(name);
  made.set(name, turn.value);
  return turn.value;
}
/** Apunta las mallas que pida `ask` para ir haciéndolas a ratos con `chisel`, sin parar el juego. */
export function foresee(ask: () => void) {
  later = true;
  try { ask(); } finally { later = false; }
}
/** Adelanta lo apuntado durante unos milisegundos. Devuelve si ya no queda nada. */
export function chisel(budget: number): boolean {
  const end = performance.now() + budget;
  for (const [name, work] of waiting) {
    for (;;) {
      const turn = work.next();
      if (turn.done) {
        waiting.delete(name);
        made.set(name, turn.value);
      }
      if (performance.now() > end) return waiting.size === 0;
      if (turn.done) break;
    }
  }
  return true;
}
function* carve(field: Field, low: Triple, high: Triple, step: number): Generator<void, BufferGeometry> {
  const [nx, ny, nz] = [0, 1, 2].map((i) => Math.ceil((high[i]! - low[i]!) / step) + 1) as [number, number, number];
  const grid = new Float32Array(nx * ny * nz);
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const B = 5;
  // Los bloques que quedan lejos de la superficie se rellenan sin mirar punto por punto.
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) {
    yield;
    for (let i = 0; i < nx; i += B) {
    const half = ((B - 1) / 2) * step;
    const middle = field(low[0] + i * step + half, low[1] + j * step + half, low[2] + k * step + half);
    const far = Math.abs(middle) > half * 1.7321 * 1.6 + step;
    for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) grid[at(a, b, c)] = far ? middle : field(low[0] + a * step, low[1] + b * step, low[2] + c * step);
    }
  }
  const spots: number[] = [];
  const index: number[] = [];
  const cell = new Int32Array(nx * ny * nz).fill(-1);
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => [n & 1, (n >> 1) & 1, n >> 2] as const);
  const edges = corners.flatMap((_, n) => [1, 2, 4].filter((bit) => !(n & bit)).map((bit) => [n, n | bit] as const));
  const jump = corners.map(([a, b, c]) => at(a, b, c));
  const d = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) {
    if (j % 24 === 0) yield;
    for (let i = 0; i < nx - 1; i++) {
    const o = at(i, j, k);
    let inside = 0;
    for (let n = 0; n < 8; n++) if ((d[n] = grid[o + jump[n]!]!) < 0) inside += 1;
    if (inside === 0 || inside === 8) continue;
    let [x, y, z, n] = [0, 0, 0, 0];
    for (const [p, q] of edges) {
      if (d[p]! < 0 === d[q]! < 0) continue;
      const t = d[p]! / (d[p]! - d[q]!);
      const [a, b] = [corners[p]!, corners[q]!];
      x += a[0] + (b[0] - a[0]) * t;
      y += a[1] + (b[1] - a[1]) * t;
      z += a[2] + (b[2] - a[2]) * t;
      n += 1;
    }
    cell[at(i, j, k)] = spots.length / 3;
    spots.push(low[0] + (i + x / n) * step, low[1] + (j + y / n) * step, low[2] + (k + z / n) * step);
    }
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) index.push(a, c, b, a, d, c);
    else index.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++) {
    if (k % 4 === 0) yield;
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const here = grid[at(i, j, k)]! < 0;
    if (here !== grid[at(i + 1, j, k)]! < 0) quad(cell[at(i, j - 1, k - 1)]!, cell[at(i, j, k - 1)]!, cell[at(i, j, k)]!, cell[at(i, j - 1, k)]!, !here);
    if (here !== grid[at(i, j + 1, k)]! < 0) quad(cell[at(i - 1, j, k - 1)]!, cell[at(i - 1, j, k)]!, cell[at(i, j, k)]!, cell[at(i, j, k - 1)]!, !here);
    if (here !== grid[at(i, j, k + 1)]! < 0) quad(cell[at(i - 1, j - 1, k)]!, cell[at(i, j - 1, k)]!, cell[at(i, j, k)]!, cell[at(i - 1, j, k)]!, !here);
    }
  }
  const normals = new Float32Array(spots.length);
  const e = step * 0.5;
  for (let i = 0; i < spots.length; i += 3) {
    if (i % 600 === 0) yield;
    const [x, y, z] = [spots[i]!, spots[i + 1]!, spots[i + 2]!];
    const [a, b, c] = [field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)];
    const long = Math.hypot(a, b, c) || 1;
    normals.set([a / long, b / long, c / long], i);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(spots), 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setIndex(index);
  return geometry;
}
/** Copia de una malla con el color que diga `tint` en cada punto. */
export function tinted(source: BufferGeometry, tint: (x: number, y: number, z: number) => readonly [number, number, number]): BufferGeometry {
  const copy = new BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes)) copy.setAttribute(name, attribute);
  copy.setIndex(source.index);
  const spots = source.getAttribute('position');
  const colors = new Float32Array(spots.count * 3);
  for (let i = 0; i < spots.count; i++) colors.set(tint(spots.getX(i), spots.getY(i), spots.getZ(i)).map((c) => c ** 2.2), i * 3);
  copy.setAttribute('color', new BufferAttribute(colors, 3));
  return copy;
}
