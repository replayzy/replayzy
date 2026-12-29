import { BackSide, BufferAttribute, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, Vector4 } from 'three';
import type { BufferGeometry } from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp } from '@/game-kit/math';
import { bright } from '@/game-kit/three';
import type { Mood } from '@/game-kit/three';
import { blendTone, block, cut, dome, Dust, fbm, fitted, noise, orb, piece, Prop, ridge, ring, rod, slab, stone, strut, studio, StudioWorld, surface, tone, turned } from '@/game-kit/studio';
import type { Look, Piece, Surface, Tone } from '@/game-kit/studio';
import { FIELD, moverAt, PORTAL } from './sim';
import { planetOf } from './levels';
import type { Hole } from './levels';

/** Del campo (100×60) al mundo. */
export const M = 0.2;
export const wx = (x: number) => (x - FIELD.width / 2) * M;
export const wz = (y: number) => (y - FIELD.height / 2) * M;
const [W, H] = [FIELD.width * M, FIELD.height * M];
const CUP = 0.5;
export const RADIUS = 0.32;

interface Planet { mood: Mood; look: Look; land: readonly [string, string]; turf: readonly [string, string]; dust: string; wall: string; trim: string; rocks: string; hills: number; steam: readonly [string, string]; dome: readonly [string, string, string]; rough: number }
const PLANETS: readonly Planet[] = [
  {
    mood: { sky: '#b98a68', above: '#e8c4a0', below: '#7a4228', sun: '#fff0dc', ambient: 0.85, power: 3.8 }, look: { exposure: 0.92, bloom: 0.16, threshold: 1, vignette: 0.4, grain: 0.035, contrast: 1.05, saturation: 0.86 },
    land: ['#a06a4c', '#70452f'], turf: ['#b88562', '#a06a49'], dust: '#d8b494', wall: '#a9a49a', trim: '#d3cdc0', rocks: '#7d4229', hills: 3.4, steam: ['#e8d8c8', '#c9a88c'], dome: ['#8a6a58', '#d8ac86', '#7a4a30'], rough: 0.96,
  },
  {
    mood: { sky: '#0a1018', above: '#a8c8e8', below: '#7890a4', sun: '#f4f8ff', ambient: 0.5, power: 3.8 }, look: { exposure: 0.86, bloom: 0.18, threshold: 1, vignette: 0.44, grain: 0.035, contrast: 1.07, saturation: 0.92 },
    land: ['#b4c8d2', '#6d8b9c'], turf: ['#d3e2e8', '#a2bcc9'], dust: '#eef3f4', wall: '#c8642c', trim: '#e0ddd4', rocks: '#a8c0cc', hills: 2.4, steam: ['#ffffff', '#cfe4ee'], dome: ['#05070c', '#2a3846', '#8aa4b4'], rough: 0.5,
  },
  {
    mood: { sky: '#a87c40', above: '#f0cc88', below: '#5a4428', sun: '#ffdca4', ambient: 0.85, power: 3.1 }, look: { exposure: 0.95, bloom: 0.18, threshold: 1, vignette: 0.46, grain: 0.04, contrast: 1.06, saturation: 0.95 },
    land: ['#6c5b48', '#3a3028'], turf: ['#85745c', '#62533f'], dust: '#b99a52', wall: '#8d949a', trim: '#c08e34', rocks: '#40362e', hills: 3, steam: ['#e8d49a', '#b8964e'], dome: ['#8a6430', '#d0a058', '#4a3a26'], rough: 0.9,
  },
];

/** Grietas largas de Europa: rectas que cruzan la textura y casan en los bordes. */
const LINES = Array.from({ length: 60 }, (_, i) => ({ a: Math.round(noise(i, 1.5) * 6 - 3), b: Math.round(noise(i, 8.5) * 6 - 3) || 1, c: noise(i, 4.5), w: 0.0012 + noise(i, 6.5) ** 3 * 0.005 }));
function lineae(u: number, v: number, from: number): number {
  let sum = 0;
  const bend = (fbm(u * 4, v * 4, 3, { period: 4, z: from + 3 }) - 0.5) * 0.07;
  for (let i = from; i < from + (from ? 7 : 16); i++) {
    const { a, b, c, w } = LINES[i]!;
    const at = a * u + b * v + c * 7 + bend * (1 + c);
    sum = Math.max(sum, 1 - Math.abs(at - Math.round(at)) / Math.hypot(a, b) / (from ? w * 2.4 : w));
  }
  return clamp(sum, 0, 1);
}
/** Placas de basalto: a cada punto, la celda más cercana y lo lejos que queda la junta. */
function plates(u: number, v: number) {
  const n = 7;
  let [first, second, shade] = [9, 9, 0];
  const [cx, cy] = [Math.floor(u * n), Math.floor(v * n)];
  for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) {
    const [i, j] = [((x % n) + n) % n, ((y % n) + n) % n];
    const d = Math.hypot(x + noise(i, j, 3) - u * n, y + noise(i, j, 8) - v * n);
    if (d < first) [second, first, shade] = [first, d, noise(i, j, 5)];
    else if (d < second) second = d;
  }
  return { edge: second - first, shade };
}

/** Suelo de cada planeta: polvo con impactos, hielo agrietado y basalto. */
const GROUND: readonly (() => Surface)[] = [
  () => surface('golf-marte', {
    size: 512, depth: 4.5,
    height: (u, v) => {
      let h = fbm(u * 14, v * 14, 5, { period: 14, gain: 0.62 });
      for (let i = 0; i < 38; i++) {
        const [cx, cy, r] = [noise(i, 3.5), noise(i, 9.5), 0.006 + noise(i, 5.5) ** 4 * 0.035];
        const [dx, dy] = [Math.abs(u - cx), Math.abs(v - cy)];
        const d = Math.hypot(Math.min(dx, 1 - dx), Math.min(dy, 1 - dy)) / r;
        if (d < 1) h += Math.sqrt(1 - d * d) * 0.2;
      }
      return h;
    },
    color: (u, v, h) => { const k = 0.86 + (h - 0.5) * 0.3 + (noise(u * 120, v * 120, 3, 120) - 0.5) * 0.16; return [k, k, k]; },
  }),
  () => surface('golf-europa', {
    size: 1024, depth: 2.6,
    height: (u, v) => 0.6 + fbm(u * 12, v * 12, 5, { period: 12 }) * 0.25 - lineae(u, v, 0) * 0.35 + lineae(u + 0.004, v + 0.003, 0) * 0.2,
    color: (u, v) => {
      const base = 0.88 + (fbm(u * 8, v * 8, 5, { period: 8, z: 5 }) - 0.5) * 0.3;
      return blendTone(blendTone([base, base, base], [0.5, 0.68, 0.76], lineae(u, v, 0) * 0.75), [0.66, 0.5, 0.4], lineae(u, v, 40) * 0.6);
    },
    rough: (u, v) => 0.35 + fbm(u * 9, v * 9, 4, { period: 9, z: 8 }) * 0.7,
  }),
  () => surface('golf-venus', {
    size: 1024, depth: 5,
    height: (u, v) => Math.min(1, plates(u, v).edge * 6) * 0.26 + plates(u, v).shade * 0.12 + fbm(u * 30, v * 30, 4, { period: 30 }) * 0.36,
    color: (u, v, h) => {
      const { edge, shade } = plates(u, v);
      const k = (0.62 + h * 0.3 + shade * 0.16) * (0.78 + Math.min(1, edge * 7) * 0.22);
      const s = clamp((fbm(u * 5, v * 5, 5, { period: 5, z: 9 }) - 0.55) * 5, 0, 1) * 0.5;
      return blendTone([k, k, k], [k + 0.1, 0.88 * k + 0.05, 0.52 * k], s);
    },
  }),
];
const plating = () => surface('golf-chapa', {
  size: 512, depth: 3,
  height: (u, v) => {
    const seam = Math.min((u * 2) % 1, 1 - ((u * 2) % 1), (v * 2) % 1, 1 - ((v * 2) % 1));
    const [a, b] = [((u * 16) % 1) - 0.5, ((v * 16) % 1) - 0.5];
    return (seam < 0.012 ? 0 : 0.5) + (seam > 0.03 && seam < 0.09 && Math.hypot(a, b) < 0.2 ? 0.14 : 0) + noise(u * 60, v * 60, 2, 60) * 0.03;
  },
  color: (u, v, h) => { const k = (h < 0.2 ? 0.5 : 0.95) - Math.max(0, fbm(u * 5, v * 5, 5, { period: 5 }) - 0.5) * 0.5; return [k, k, k]; },
  rough: (u, v) => 0.45 + fbm(u * 6, v * 6, 4, { period: 6, z: 4 }) * 0.5,
});
const hazard = () => surface('golf-franjas', {
  size: 256, depth: 1, height: (u, v) => fbm(u * 20, v * 20, 3, { period: 20 }) * 0.2,
  color: (u, v) => { const worn = fbm(u * 9, v * 9, 4, { period: 9 }) > 0.64; return worn ? [0.36, 0.34, 0.32] : (u * 4 + v * 4) % 1 < 0.5 ? [0.86, 0.6, 0.1] : [0.09, 0.09, 0.09]; },
});

type Spot = readonly [number, number, number];
/** Altura del campo: cuencos de los cráteres y conos de los géiseres. La física es la de siempre; esto solo la enseña. */
export function heightOf(hole: Hole, x: number, z: number): number {
  let y = 0;
  for (const [cx, cy, r] of hole.craters ?? []) {
    const [R, d] = [r * M, Math.hypot(x - wx(cx), z - wz(cy))];
    if (d < R) y += -0.3 * R * (1 - (d / R) ** 2) + 0.07 * (d / R) ** 6;
    else y += 0.07 * Math.max(0, 1 - (d - R) / 0.6) ** 2;
  }
  for (const [cx, cy, r] of hole.geysers ?? []) {
    const [R, d] = [r * M, Math.hypot(x - wx(cx), z - wz(cy))];
    if (d < R) y += d < 0.22 ? 0.12 : 0.24 * (1 - (d - 0.22) / (R - 0.22)) ** 2;
  }
  return y;
}

/** Malla de terreno: `rise` da la altura y `tint` el color de cada punto. */
function terrain(w: number, d: number, nx: number, nz: number, rise: (x: number, z: number) => number, tint: (x: number, z: number, y: number) => Tone, grain: number): BufferGeometry {
  const geometry = new PlaneGeometry(w, d, nx, nz).rotateX(-Math.PI / 2);
  const spots = geometry.getAttribute('position');
  const colors = new Float32Array(spots.count * 3);
  const uv = new Float32Array(spots.count * 2);
  for (let i = 0; i < spots.count; i++) {
    const [x, z] = [spots.getX(i), spots.getZ(i)];
    const y = rise(x, z);
    spots.setY(i, y);
    // Los tonos se dan como se ven; la tarjeta los quiere lineales.
    colors.set(tint(x, z, y).map((c) => c ** 2.2), i * 3);
    uv.set([x / grain, z / grain], i * 2);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3)).setAttribute('uv', new BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}

/** Hueco con paredes que se pierden en la oscuridad. */
function shaft(geometry: BufferGeometry, deep: number, color: string) {
  const spots = geometry.getAttribute('position');
  const [r, g, b] = tone(color);
  const colors = new Float32Array(spots.count * 3);
  for (let i = 0; i < spots.count; i++) {
    const k = clamp(1 + spots.getY(i) / deep, 0, 1) ** 2;
    colors.set([(r * k) ** 2.2, (g * k) ** 2.2, (b * k) ** 2.2], i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, side: BackSide }));
}

/** Un hoyo en 3D: campo, base, trampas y alrededores. */
export class Links extends StudioWorld {
  readonly bits;
  readonly steam: Dust;
  private readonly hole: Hole;
  private readonly planet: Planet;
  private puff = 0;

  constructor(hole: Hole) {
    const index = planetOf(hole);
    const planet = PLANETS[index]!;
    super({ mood: planet.mood, near: 40, far: 84, sun: [-10, 11, 5], shadow: 14, detail: 2048 });
    this.hole = hole;
    this.planet = planet;
    this.look = planet.look;
    this.surroundings = studio(dome(...planet.dome, 0.9), [[[-60, 60, 30], 26, 26, planet.mood.sun, 6]]);
    const s = this.scene;
    const ground = GROUND[index]!();
    const std = (color: string, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });
    const [high, low, turfA, turfB, dusty] = [...planet.land, ...planet.turf, planet.dust].map(tone) as [Tone, Tone, Tone, Tone, Tone];
    const seed = Number(hole.id);

    const earth = (rough: number) => (index === 1
      ? new MeshPhysicalMaterial({ map: ground.map, normalMap: ground.normalMap, roughnessMap: ground.roughnessMap, roughness: rough, clearcoat: 0.5, clearcoatRoughness: 0.25, vertexColors: true })
      : new MeshStandardMaterial({ map: ground.map, normalMap: ground.normalMap, roughness: rough, vertexColors: true }));
    // Alrededores: lomas, y un hueco bajo el campo para que los pozos no enseñen suelo.
    const land = new Mesh(terrain(150, 130, 190, 170, (x, z) => {
      if (Math.abs(x) < W / 2 && Math.abs(z) < H / 2) return -9;
      const far = Math.max(Math.abs(x) - W / 2, Math.abs(z) - H / 2);
      return -0.62 + (fbm(x * 0.16 + 40 + seed, z * 0.16 + 40, 4) - 0.5) * 1.1 * clamp(far / 4, 0, 1) + ridge(x * 0.05 + 9 + seed * 3, z * 0.05 + 9, 4) * planet.hills * clamp((far - 3) / 14, 0, 1);
    }, (x, z, y) => blendTone(low, high, clamp(0.42 + (fbm(x * 0.3 + 60, z * 0.3 + 60, 4) - 0.5) * 1.6 + (y + 0.6) * 0.14, 0, 1)), 5), earth(planet.rough));
    const shade = (x: number, z: number) => {
      let near = Math.min(W / 2 - Math.abs(x), H / 2 - Math.abs(z));
      for (const [a, b, w, h] of hole.walls ?? []) near = Math.min(near, Math.hypot(Math.max(wx(a) - x, x - wx(a + w), 0), Math.max(wz(b) - z, z - wz(b + h), 0)));
      return 0.66 + 0.34 * clamp(near / 0.45, 0, 1);
    };
    const field = new Mesh(terrain(W, H, 240, 144, (x, z) => heightOf(hole, x, z) + (fbm(x * 1.6 + 30, z * 1.6 + 30, 3) - 0.5) * 0.035, (x, z, y) => {
      // Rastrillado en franjas, como un búnker recién peinado.
      let c = blendTone(turfB, turfA, clamp(0.55 + (fbm(x * 0.5 + 20, z * 0.5 + 20 + seed, 4) - 0.5) * 1.3 + Math.sin(z * 9 + Math.sin(x * 0.4) * 1.2) * 0.07, 0, 1));
      for (const [cx, cy, r] of hole.dust ?? []) {
        const d = Math.hypot(x - wx(cx), z - wz(cy)) / (r * M) + (fbm(x * 1.4 + 9, z * 1.4 + 9, 3) - 0.5) * 0.12;
        c = blendTone(c, dusty, clamp((1 - d) * 18, 0, 1) * (0.82 + Math.sin(x * 12 + Math.sin(z * 2.2) * 1.4) * 0.16));
      }
      for (const [cx, cy, r] of hole.geysers ?? []) c = blendTone(c, tone(index === 1 ? '#8fc4d4' : index === 2 ? '#c9b04a' : '#d8c4ae'), clamp(1.1 - Math.hypot(x - wx(cx), z - wz(cy)) / (r * M), 0, 1) * 0.8);
      const k = shade(x, z) * (1 + Math.min(0, y + 0.02) * 0.9);
      return [c[0] * k, c[1] * k, c[2] * k];
    }, 5), this.pierce(earth(planet.rough)));
    for (const mesh of [land, field]) mesh.receiveShadow = true;
    s.add(land, field);
    const cup = shaft(new CylinderGeometry(CUP, CUP, 0.9, 40, 6, true).translate(0, -0.45, 0), 1.1, '#8a8680');
    const bottom = new Mesh(new CylinderGeometry(CUP, CUP, 0.02, 32), new MeshBasicMaterial({ color: '#0a0908' }));
    bottom.position.y = -0.9;
    cup.add(bottom);
    cup.position.set(wx(hole.cup[0]), 0.02, wz(hole.cup[1]));
    s.add(cup);
    for (const [x, y, w, h] of hole.pits ?? []) {
      const box = shaft(new PlaneGeometry(1, 1), 3, planet.turf[1]);
      box.geometry = join3(w * M, h * M, planet.turf[1]);
      box.position.set(wx(x + w / 2), 0.02, wz(y + h / 2));
      s.add(box);
    }

    const [chapa, bands] = [plating(), hazard()];
    const panel = (color: string, metalness = 0.25) => new MeshStandardMaterial({ color, map: chapa.map, normalMap: chapa.normalMap, roughnessMap: chapa.roughnessMap, roughness: 0.75, metalness, vertexColors: true });
    const steel = std('#8f9498', 0.38, 0.9);
    const dark = std('#1d1e20', 0.6, 0.4);
    const unit = [block(1, 1, 1)];
    const sheet = () => fitted(panel(planet.wall), 0.5);
    const light = (power: number) => { const m = bright(1) as MeshBasicMaterial; m.color.setScalar(power); return m; };
    const rocks = new MeshStandardMaterial({ map: ground.map, normalMap: ground.normalMap, roughness: 0.95, vertexColors: true });
    const glass = new MeshPhysicalMaterial({ color: '#20282c', roughness: 0.05, metalness: 0.3, clearcoat: 1, envMapIntensity: 1.6, vertexColors: true });
    this.bits = {
      rail: new Prop(s, [{ pieces: unit, material: sheet() }], 6),
      cap: new Prop(s, [{ tint: true, pieces: unit, material: std('#ffffff', 0.4, 0.55) }], 60),
      bolt: new Prop(s, [{ pieces: [rod(0.055, 0.055, 0.05, {}, 6)], material: steel }], 60),
      wall: new Prop(s, [{ pieces: unit, material: sheet() }], 28),
      mover: new Prop(s, [{ pieces: unit, material: fitted(new MeshStandardMaterial({ map: bands.map, roughness: 0.7, metalness: 0.2, vertexColors: true }), 0.4) }], 4),
      track: new Prop(s, [{ pieces: unit, material: dark }], 8),
      mill: new Prop(s, [
        { pieces: [0, 1].flatMap((k) => [slab(2, 0.1, 0.2, 0.02, { at: [0, 0.2, 0], turn: [0, k * Math.PI / 2, 0] }), slab(2, 0.1, 0.2, 0.02, { at: [0, 0.44, 0], turn: [0, k * Math.PI / 2, 0] }), ...[-0.8, -0.55, -0.3, 0.3, 0.55, 0.8].map((x, i) => piece(strut([x - 0.11, 0.2, 0], [x + 0.11, 0.44, 0], 0.03), { turn: [0, k * Math.PI / 2 + (i % 2 ? 0 : 0), 0] }))]), material: steel },
        { pieces: [0, 1, 2, 3].map((k) => block(0.2, 0.36, 0.24, { at: [Math.cos(k * Math.PI / 2) * 0.9, 0.32, Math.sin(k * Math.PI / 2) * 0.9], turn: [0, -k * Math.PI / 2, 0] })), material: new MeshStandardMaterial({ map: bands.map, roughness: 0.7, vertexColors: true }) },
      ], 4),
      hub: new Prop(s, [{ pieces: [turned([[0, 0], [0.55, 0], [0.55, 0.1], [0.36, 0.16], [0.34, 0.56], [0.24, 0.66], [0, 0.68]], {}, 32)], material: panel(planet.trim, 0.4) }, { pieces: [orb(0.08, { at: [0, 0.72, 0] })], material: light(3), shadow: false }], 4),
      belt: new Prop(s, [{ pieces: unit, material: dark }, ], 4),
      arrow: new Prop(s, [{ tint: true, shadow: false, pieces: [cut([[-0.22, -0.26], [-0.05, -0.26], [0.2, 0], [-0.05, 0.26], [-0.22, 0.26], [0.03, 0]], 0.02, 0, { turn: [-Math.PI / 2, 0, 0] })], material: light(1.7) }], 40),
      gate: new Prop(s, [
        { pieces: [turned([[0.62, 0], [0.86, 0], [0.88, 0.05], [0.8, 0.11], [0.66, 0.11], [0.62, 0.05]], {}, 48), ...Array.from({ length: 6 }, (_, i) => slab(0.16, 0.1, 0.12, 0.02, { at: [Math.cos(i * 1.047) * 0.84, 0.08, Math.sin(i * 1.047) * 0.84], turn: [0, -i * 1.047, 0] }))], material: steel },
        { pieces: [rod(0.63, 0.63, 0.01, { at: [0, 0.02, 0] }, 40)], material: new MeshStandardMaterial({ color: '#050507', roughness: 0.2, vertexColors: true }) },
      ], 4),
      loop: new Prop(s, [{ tint: true, shadow: false, pieces: [ring(1, 0.03, { turn: [Math.PI / 2, 0, 0] })], material: light(2.6) }], 16),
      gem: new Prop(s, [{ pieces: [rod(0.13, 0.15, 0.34, {}, 6), rod(0.01, 0.13, 0.16, { at: [0, 0.25, 0] }, 6), rod(0.15, 0.02, 0.12, { at: [0, -0.23, 0] }, 6)], material: new MeshPhysicalMaterial({ color: '#4fc8bc', roughness: 0.08, clearcoat: 1, envMapIntensity: 2, emissive: '#1f8f88', emissiveIntensity: 0.55, flatShading: true, vertexColors: true }) }], 3),
      cup: new Prop(s, [{ pieces: [ring(CUP + 0.03, 0.05, { turn: [Math.PI / 2, 0, 0], scale: [1, 1, 0.7] })], material: std('#e4e0d6', 0.35, 0.5) }]),
      // Sin aire no ondea: una varilla la mantiene abierta, como en la Luna.
      flag: new Prop(s, [
        { pieces: [rod(0.022, 0.026, 2.5, { at: [0, 0.75, 0] }, 12), rod(0.014, 0.014, 0.96, { at: [0.47, 1.97, 0], turn: [0, 0, Math.PI / 2] }, 8), orb(0.04, { at: [0, 2.02, 0] })], material: steel },
        { pieces: [pennant()], material: new MeshStandardMaterial({ color: '#c04a28', roughness: 0.9, side: 2, vertexColors: true }) },
      ]),
      dot: new Prop(s, [{ tint: true, shadow: false, pieces: [orb(1, {}, 12)], material: bright(0.92) }], 70),
      hoop: new Prop(s, [{ tint: true, shadow: false, pieces: [ring(1, 0.035, { turn: [Math.PI / 2, 0, 0], scale: [1, 1, 0.3] })], material: bright(0.7) }], 4),
      rockA: new Prop(s, [{ pieces: [stone(1, 0.55, 3, 5, { scale: [1, 0.72, 0.9], color: planet.rocks })], material: rocks }], 70),
      rockB: new Prop(s, [{ pieces: [stone(1, 0.7, 8, 5, { scale: [0.9, 0.62, 1.1], color: planet.rocks })], material: rocks }], 70),
      habitat: new Prop(s, [
        { pieces: [turned([[0, -0.3], [1.72, -0.3], [1.72, 0], [1.52, 0], [1.5, 0.5], [1.25, 1.02], [0.7, 1.4], [0, 1.5]], {}, 40), slab(1.1, 0.95, 1.5, 0.12, { at: [1.75, 0.2, 0] }), ...Array.from({ length: 8 }, (_, i) => block(0.05, 1.06, 0.05, { at: [Math.cos(i * 0.785) * 1.42, 0.5, Math.sin(i * 0.785) * 1.42], turn: [0, -i * 0.785, 0.3] }))], material: panel('#c9c5bb', 0.1) },
        { pieces: [slab(0.04, 0.6, 0.6, 0.02, { at: [2.31, 0.2, 0] }), ...[-0.5, 0.5].map((a) => rod(0.17, 0.17, 0.08, { at: [Math.cos(2.1 + a) * 1.36, 0.82, Math.sin(2.1 + a) * 1.36], turn: [Math.PI / 2 - 0.4, 0, a] }))], material: glass },
        { pieces: [rod(0.02, 0.02, 1.2, { at: [0.2, 2, 0.2] }), rod(0.05, 0.05, 0.2, { at: [-0.4, 1.5, -0.1] })], material: steel },
      ], 4),
      dish: new Prop(s, [
        { pieces: [turned([[0, 0], [0.3, 0.05], [0.6, 0.2], [0.82, 0.42], [0.8, 0.44], [0.58, 0.23], [0.3, 0.09], [0, 0.04]], { at: [0, 1.25, 0], turn: [0.7, 0, 0.3] }, 40)], material: panel('#d4d0c6', 0.1) },
        { pieces: [rod(0.05, 0.08, 1.4, { at: [0, 0.55, 0] }), ...[0, 1, 2].map((i) => strut([0, 0.6, 0], [Math.cos(i * 2.094) * 0.5, -0.15, Math.sin(i * 2.094) * 0.5], 0.025)), piece(rod(0.015, 0.015, 0.6, { at: [0, 0.3, 0] }), { at: [0, 1.25, 0], turn: [0.7, 0, 0.3] })], material: steel },
      ], 4),
      solar: new Prop(s, [
        { pieces: [slab(2.2, 0.05, 1.2, 0.01, { at: [0, 0.75, 0], turn: [0.5, 0, 0] })], material: new MeshPhysicalMaterial({ color: '#16203a', roughness: 0.18, metalness: 0.5, clearcoat: 1, vertexColors: true }) },
        { pieces: [...[-1.1, -0.55, 0, 0.55, 1.1].map((x) => piece(block(0.025, 0.02, 1.2, { at: [x, 0.03, 0] }), { at: [0, 0.75, 0], turn: [0.5, 0, 0] })), ...[-0.6, 0, 0.6].map((z) => piece(block(2.22, 0.02, 0.025, { at: [0, 0.03, z] }), { at: [0, 0.75, 0], turn: [0.5, 0, 0] })), ...[-0.8, 0.8].map((x) => rod(0.035, 0.035, 0.9, { at: [x, 0.3, 0] }))], material: steel },
      ], 6),
      rover: new Prop(s, [
        { pieces: [slab(1.3, 0.3, 0.8, 0.06, { at: [0, 0.5, 0] }), slab(0.24, 0.16, 0.34, 0.03, { at: [0.48, 1.16, 0] })], material: panel('#d4d0c6', 0.1) },
        { pieces: [...[-0.55, 0, 0.55].flatMap((x) => [-0.5, 0.5].map((z) => rod(0.21, 0.21, 0.18, { at: [x, 0.2, z], turn: [Math.PI / 2, 0, 0] }, 20))), rod(0.03, 0.03, 0.6, { at: [0.48, 0.86, 0] })], material: dark },
        { pieces: [slab(0.9, 0.03, 0.72, 0.01, { at: [-0.18, 0.68, 0] }), ...[-0.08, 0.08].map((z) => rod(0.04, 0.04, 0.03, { at: [0.61, 1.17, z], turn: [0, 0, Math.PI / 2] }))], material: glass },
      ], 3),
    };
    this.steam = new Dust(s, 260, -0.3, 0.9);
  }

  /** Recorta el hoyo y los pozos en el material del campo, con el borde limpio. */
  private pierce<T extends MeshStandardMaterial>(material: T): T {
    const pits = (this.hole.pits ?? []).map(([x, y, w, h]) => new Vector4(wx(x), wz(y), wx(x + w), wz(y + h)));
    while (pits.length < 4) pits.push(new Vector4(99, 99, 99, 99));
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { pits: { value: pits }, cup: { value: new Vector4(wx(this.hole.cup[0]), wz(this.hole.cup[1]), CUP, 0) } });
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 floorAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloorAt = position.xz;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 floorAt; uniform vec4 pits[4]; uniform vec4 cup;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          if (distance(floorAt, cup.xy) < cup.z) discard;
          for (int i = 0; i < 4; i++) if (floorAt.x > pits[i].x && floorAt.x < pits[i].z && floorAt.y > pits[i].y && floorAt.y < pits[i].w) discard;`);
    };
    return material;
  }

  /** Todo menos la bola. */
  paint(clock: number, time: number, gems: readonly { x: number; y: number }[]) {
    const { bits, hole, planet } = this;
    for (const prop of Object.values(bits)) prop.begin();
    // La base y las rocas de alrededor.
    const out = (dx: number, dz: number, angle: number) => [Math.cos(angle) * (W / 2 + dx), Math.sin(angle) * (H / 2 + dz)] as const;
    ([['habitat', 3.9, 3.8, 0.62, 2.4], ['dish', 2.3, 2.3, 0.2, 0.8], ['solar', 2.8, 2.6, 0.9, 0], ['rover', 2.2, 2.3, 0.42, 1.2], ['solar', 2.8, 2.6, 0.82, 0], ['dish', 2.6, 2.4, 0.58, 2], ['habitat', 5, 4.4, 0.08, 1], ['rover', 2.6, 2.4, 0.72, 4]] as const).forEach(([name, dx, dz, turn, ry]) => {
      const [x, z] = out(dx, dz, (turn + Number(hole.id) * 0.13) * Math.PI * 2);
      bits[name].put(x, -0.5, z, { ry: ry + Number(hole.id) });
    });
    for (let i = 0; i < 90; i++) {
      const spread = 0.9 + noise(i, 2.5) ** 2 * 15;
      const [x, z] = out(spread, spread, i * 2.4);
      if (Math.abs(x) < W / 2 + 0.7 && Math.abs(z) < H / 2 + 0.7) continue;
      bits[i % 2 ? 'rockA' : 'rockB'].put(x, -0.62, z, { ry: i * 1.9, s: 0.12 + noise(i, 7.5) ** 3 * 1.5 });
    }
    // Barandillas: panel, pasamanos y tornillos.
    for (const side of [-1, 1]) {
      bits.rail.put(0, -0.1, side * (H / 2 + 0.17), { sx: W + 0.68, sy: 1.1, sz: 0.34 });
      bits.rail.put(side * (W / 2 + 0.17), -0.1, 0, { sx: 0.34, sy: 1.1, sz: H });
      bits.cap.put(0, 0.48, side * (H / 2 + 0.17), { sx: W + 0.76, sy: 0.07, sz: 0.42, color: planet.trim });
      bits.cap.put(side * (W / 2 + 0.17), 0.48, 0, { sx: 0.42, sy: 0.07, sz: H - 0.08, color: planet.trim });
      for (let i = 0; i < 9; i++) bits.bolt.put((i - 4) * (W / 8), 0.53, side * (H / 2 + 0.17));
      for (let i = 1; i < 6; i++) bits.bolt.put(side * (W / 2 + 0.17), 0.53, (i - 3) * (H / 6));
    }
    for (const [x, y, r] of hole.craters ?? []) for (let i = 0; i < 16; i++) {
      const [a, k] = [i * 0.3927 + noise(i, x), r * M * (1.02 + noise(i, y + 0.5) * 0.18)];
      const [px, pz] = [wx(x) + Math.cos(a) * k, wz(y) + Math.sin(a) * k];
      if (Math.abs(px) < W / 2 && Math.abs(pz) < H / 2) bits[i % 2 ? 'rockA' : 'rockB'].put(px, 0.05, pz, { s: 0.05 + noise(i, x + 3.5) * 0.09, ry: i });
    }
    for (const [x, y, pw, ph] of hole.pits ?? []) {
      const [cx, cz, w, h] = [wx(x + pw / 2), wz(y + ph / 2), pw * M, ph * M];
      for (const side of [-1, 1]) {
        bits.cap.put(cx, 0.015, cz + side * (h / 2 + 0.05), { sx: w + 0.2, sy: 0.05, sz: 0.1, color: '#d9a02c' });
        bits.cap.put(cx + side * (w / 2 + 0.05), 0.015, cz, { sx: 0.1, sy: 0.05, sz: h, color: '#d9a02c' });
      }
    }
    for (const [x, y, bw, bh, dx, dy] of hole.boosts ?? []) {
      bits.belt.put(wx(x + bw / 2), 0.005, wz(y + bh / 2), { sx: bw * M, sy: 0.06, sz: bh * M });
      for (let i = 0; i < 6; i++) {
        const k = ((i / 6 + time * 0.7) % 1) - 0.5;
        for (const side of [-0.25, 0.25]) bits.arrow.put(wx(x + bw / 2 + (dx ? k * bw * dx : side * bw)), 0.045, wz(y + bh / 2 + (dy ? k * bh * dy : side * bh)), { ry: Math.atan2(-dy, dx), color: Math.abs(k) > 0.42 ? '#5a3808' : '#ffa52a' });
      }
    }
    for (const [ax, ay, bx, by] of hole.portals ?? []) for (const [x, y, color] of [[ax, ay, '#3aa8f0'], [bx, by, '#ff8a2a']] as const) {
      bits.gate.put(wx(x), 0, wz(y), { s: (PORTAL * M) / 0.62 });
      for (let i = 0; i < 4; i++) {
        const k = (time * 0.6 + i / 4) % 1;
        bits.loop.put(wx(x), 0.05, wz(y), { s: PORTAL * M * (1 - k * 0.85), color });
      }
    }
    const wall = (x: number, y: number, bw: number, bh: number) => {
      bits.wall.put(wx(x + bw / 2), 0.24, wz(y + bh / 2), { sx: bw * M, sy: 0.6, sz: bh * M });
      bits.cap.put(wx(x + bw / 2), 0.55, wz(y + bh / 2), { sx: bw * M + 0.05, sy: 0.05, sz: bh * M + 0.05, color: planet.trim });
      bits.wall.put(wx(x + bw / 2), 0.56, wz(y + bh / 2), { sx: bw * M - 0.14, sy: 0.08, sz: bh * M - 0.14 });
    };
    for (const [x, y, bw, bh] of hole.walls ?? []) wall(x, y, bw, bh);
    for (const mover of hole.movers ?? []) {
      const { x, y } = moverAt(mover, clock);
      const [bw, bh, dx, dy] = [mover[2], mover[3], mover[4], mover[5]];
      bits.track.put(wx(mover[0] + bw / 2), 0.012, wz(mover[1] + bh / 2), { sx: dx ? (Math.abs(dx) * 2 + bw) * M : 0.14, sy: 0.05, sz: dy ? (Math.abs(dy) * 2 + bh) * M : 0.14 });
      bits.mover.put(wx(x + bw / 2), 0.32, wz(y + bh / 2), { sx: bw * M, sy: 0.54, sz: bh * M });
    }
    for (const [x, y, half, turns] of hole.mills ?? []) {
      bits.mill.put(wx(x), 0, wz(y), { ry: -clock * turns * Math.PI * 2, sx: half * M, sz: half * M });
      bits.hub.put(wx(x), 0, wz(y));
    }
    gems.forEach(({ x, y }, i) => bits.gem.put(wx(x), 0.44 + Math.sin(time * 2 + i) * 0.04, wz(y), { ry: time * 0.9 + i }));
    const [cx, cz] = [wx(hole.cup[0]), wz(hole.cup[1])];
    bits.cup.put(cx, 0.02, cz);
    bits.flag.put(cx, 0, cz, { ry: 0.25 });
  }

  get powder(): readonly string[] { return [this.planet.dust, this.planet.turf[0]]; }

  /** Vapor de los géiseres. */
  breathe(dt: number) {
    this.puff += dt;
    this.steam.update(dt);
    if (this.puff < 0.06) return;
    this.puff = 0;
    for (const [x, y] of this.hole.geysers ?? []) this.steam.burst(wx(x), 0.15, wz(y), { count: 1, color: this.planet.steam, speed: 0.25, size: 0.45, grow: 1.3, life: 1.5, up: 2.6, alpha: 0.34, spread: 0.12 });
  }

  flush() {
    for (const prop of Object.values(this.bits)) prop.flush();
    this.steam.render();
  }
}

/** Paredes de un pozo rectangular, de `w` por `h`, que bajan a oscuras. */
function join3(w: number, h: number, color: string): BufferGeometry {
  const deep = 3;
  const geometry = block(w, deep, h, { at: [0, -deep / 2, 0] });
  const spots = geometry.getAttribute('position');
  const [r, g, b] = tone(color);
  const colors = new Float32Array(spots.count * 3);
  for (let i = 0; i < spots.count; i++) {
    const k = spots.getY(i) > -0.1 ? 0.62 : 0;
    colors.set([(r * k) ** 2.2, (g * k) ** 2.2, (b * k) ** 2.2], i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  // Sin tapa: solo paredes y fondo.
  const keep: number[] = [];
  for (let i = 0; i < spots.count; i += 3) if (![0, 1, 2].every((k) => spots.getY(i + k) > -0.1)) keep.push(i, i + 1, i + 2);
  geometry.setIndex(keep);
  return geometry;
}
/** Tela con pliegues, colgada de su varilla. */
function pennant(): Piece {
  const cloth = new PlaneGeometry(0.94, 0.56, 24, 10);
  const spots = cloth.getAttribute('position');
  for (let i = 0; i < spots.count; i++) {
    const [x, y] = [spots.getX(i), spots.getY(i)];
    spots.setZ(i, Math.sin(x * 15 + y * 3) * 0.022 + Math.sin(x * 6 - y * 7) * 0.02);
  }
  cloth.computeVertexNormals();
  return piece(cloth, { at: [0.48, 1.69, 0] });
}

type Paint = (x: number, y: number, z: number, dent: number) => Tone;
const both = (a: string, b: string, pick: (x: number, y: number, z: number) => boolean): Paint => { const [p, q] = [tone(a), tone(b)]; return (x, y, z) => (pick(x, y, z) ? p : q); };
/** Pintura y acabado de cada bola. */
const BALLS: Record<string, { paint: Paint; roughness: number; metalness?: number; dents?: number; glow?: string }> = {
  clasica: { paint: () => tone('#eeece6'), roughness: 0.32 },
  coral: { paint: both('#ecdccb', '#c4503c', (_, y) => Math.abs(y) < 0.17), roughness: 0.32 },
  playa: { paint: (x, _, z) => [tone('#d9ac38'), tone('#ece8dc'), tone('#2f5f98')][Math.floor(((Math.atan2(z, x) / Math.PI + 1) * 3 + 0.001) % 3)]!, roughness: 0.3 },
  sandia: { paint: (x, y, z) => { const k = Math.sin(Math.atan2(z, x) * 9 + fbm(x * 3 + 9, y * 5 + 9, 3, { z: z * 3 + 9 }) * 5); return blendTone(tone('#23512c'), tone('#7ea65a'), clamp(k * 2 + 0.4, 0, 1)); }, roughness: 0.4, dents: 0.2 },
  ojo: { paint: (x, y, z) => { const d = Math.hypot(x, z); if (y < 0 || d > 0.6) return blendTone(tone('#e8e2d8'), tone('#a83a30'), clamp((ridge(x * 4 + 9, z * 4 + 9, 3) - 0.86) * 9, 0, 0.6)); return d < 0.24 ? [0.03, 0.03, 0.04] : blendTone(tone('#5a4a86'), tone('#a898cc'), clamp(noise(Math.atan2(z, x) * 12 + 40, d * 4) * 1.2 - (d > 0.54 ? 1 : 0), 0, 1)); }, roughness: 0.12, dents: 0 },
  disco: { paint: (x, y, z) => { const k = 0.6 + noise(Math.floor(Math.atan2(z, x) * 7) + 40, Math.floor(y * 8) + 20) * 0.4; return [k, k, k * 1.02]; }, roughness: 0.08, metalness: 1 },
  saturno: { paint: (_, y) => blendTone(tone('#9a7a48'), tone('#e2cb98'), fbm(3, y * 7 + 20, 3)), roughness: 0.55, dents: 0 },
  sol: { paint: (x, y, z) => { const k = clamp(fbm(x * 3 + 9, y * 3 + 9, 4, { z: z * 3 + 9 }) * 1.8 - 0.4, 0, 1); return blendTone(tone('#7a2408'), tone('#ffc860'), k); }, roughness: 0.8, dents: 0.3, glow: '#ffffff' },
};
const shapes = new Map<string, BufferGeometry>();
/** Bola con hoyuelos repartidos en espiral, como las de verdad. */
function dimpled(id: string): BufferGeometry {
  const known = shapes.get(id);
  if (known) return known.clone();
  const { paint, dents = 1 } = BALLS[id] ?? BALLS.clasica!;
  const source = new IcosahedronGeometry(1, 40);
  source.deleteAttribute('normal');
  source.deleteAttribute('uv');
  const geometry = mergeVertices(source, 1e-4);
  const spots = geometry.getAttribute('position');
  const count = 190;
  const holes = Array.from({ length: count }, (_, i) => { const y = 1 - (2 * i + 1) / count; const r = Math.sqrt(1 - y * y); return [Math.cos(i * 2.399963) * r, y, Math.sin(i * 2.399963) * r] as Spot; });
  const colors = new Float32Array(spots.count * 3);
  for (let i = 0; i < spots.count; i++) {
    const [x, y, z] = [spots.getX(i), spots.getY(i), spots.getZ(i)];
    let near = 9;
    // Van ordenados por altura: basta con mirar los de esa franja.
    const middle = ((1 - y) * count) / 2;
    for (let k = Math.max(0, Math.floor(middle - 22)); k < Math.min(count, middle + 22); k++) near = Math.min(near, (x - holes[k]![0]) ** 2 + (y - holes[k]![1]) ** 2 + (z - holes[k]![2]) ** 2);
    const dent = clamp(1 - Math.sqrt(near) / 0.108, 0, 1);
    const k = 1 - 0.034 * dents * Math.min(1, dent * 1.7);
    spots.setXYZ(i, x * k, y * k, z * k);
    colors.set(paint(x, y, z, dent).map((c) => (c * (1 - dent * 0.08 * dents)) ** 2.2), i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  shapes.set(id, geometry);
  return geometry.clone();
}
/** La bola elegida, que rueda de verdad. */
export class GolfBall {
  readonly group = new Group();
  private readonly mesh: Mesh;
  constructor(id: string) {
    const { roughness, metalness = 0, glow } = BALLS[id] ?? BALLS.clasica!;
    const material = new MeshPhysicalMaterial({ roughness, metalness, clearcoat: 0.6, clearcoatRoughness: 0.15, vertexColors: true });
    // La estrella brilla con sus propios colores.
    if (glow) material.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vColor.rgb * 2.4;'); };
    this.mesh = new Mesh(dimpled(id), material);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.scale.setScalar(RADIUS);
    if (id === 'saturno') {
      const belt = new Mesh(turned([[1.16, 0], [1.62, 0.012], [1.62, -0.012], [1.16, 0]], { color: '#cdb58a' }, 64), new MeshStandardMaterial({ roughness: 0.6, vertexColors: true, side: 2 }));
      belt.rotation.set(0.35, 0, 0.2);
      belt.castShadow = true;
      this.mesh.add(belt);
    }
    this.group.add(this.mesh);
  }
  roll(dx: number, dz: number) {
    this.mesh.rotateOnWorldAxis(this.group.up.clone().set(dz, 0, -dx).normalize(), Math.hypot(dx, dz) / RADIUS);
  }
}
/** Mezcla de alturas para la caída en el hoyo. */
export const fall = (y: number, sink: number) => lerp(y - 0.95, y, clamp(sink, 0, 1));
