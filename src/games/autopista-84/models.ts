import { BufferAttribute, BufferGeometry, CircleGeometry, Color, DynamicDrawUsage, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, SpotLight } from 'three';
import type { Material, Texture } from 'three';
import { clamp } from '@/game-kit/math';
import type { Mood } from '@/game-kit/three';
import { block, dome, fbm, Haze, Mirror, noise, piece, print, Prop, Rain, rod, slab, spike, strut, studio, StudioWorld, turned } from '@/game-kit/studio';
import type { Look, Piece } from '@/game-kit/studio';
import { TRAFFIC, trafficLayers } from './cars';
import { HALF, SEG } from './drive';
import type { CarKind, Drive } from './drive';
import { asphalt, boulders, butte, cottage, facade, foliage, palmTree, pineTree, rockSkin, saguaro, soil, tuft, waves, wood } from './nature';
import { Sky } from './sky';
import type { Air } from './sky';

interface Land extends Mood {
  air: Air;
  look: Look;
  /** Terreno, manchas, arcén y tinte del asfalto. */
  a: string; b: string; edge: string; road: string;
  /** Tiempo: lluvia y suelo mojado de 0 a 1, y niebla. */
  rain: number; wet: number; fog: number; mist: string;
}
const DAY: Look = { exposure: 0.86, bloom: 0.14, threshold: 1, vignette: 0.3, grain: 0.035, contrast: 1.07, saturation: 0.95, shades: '#dfe9f2', lights: '#fff6ea' };
const NIGHT: Look = { exposure: 1.2, bloom: 0.42, threshold: 1, vignette: 0.42, grain: 0.05, contrast: 1.08, saturation: 0.95, shades: '#d3dff5', lights: '#fff3e2' };
const LANDS: readonly Land[] = [
  { sky: '#e3b98d', above: '#c9d6e4', below: '#8a6f50', sun: '#ffcf96', ambient: 0.75, power: 3.6, air: { top: '#2f5f8f', middle: '#86a9bd', horizon: '#ecc093', sun: '#ffc98a', ridge: '#6d6a78', tall: 0.32, clouds: 0.62, night: 0, city: 0, high: 0.1 }, look: DAY, a: '#b39a70', b: '#8d8250', edge: '#a08c6c', road: '#8e8a86', rain: 0.55, wet: 0.85, fog: 0.01, mist: '#b98f72' },
  { sky: '#dfbe9c', above: '#c2d4e6', below: '#a0603a', sun: '#ffe2b8', ambient: 0.7, power: 4.1, air: { top: '#2a67a4', middle: '#7fb0d0', horizon: '#e6c7a4', sun: '#ffe6bd', ridge: '#8c5a44', tall: 0.5, clouds: 0.34, night: 0, city: 0, high: 0.4 }, look: DAY, a: '#a5653e', b: '#b9855a', edge: '#a87a56', road: '#97908a', rain: 0, wet: 0.35, fog: 0.006, mist: '#c49a78' },
  { sky: '#c4cfcf', above: '#d2dfe6', below: '#4c5638', sun: '#fff0d2', ambient: 0.95, power: 2.7, air: { top: '#5f87a3', middle: '#9fb8c4', horizon: '#cdd6d4', sun: '#fff0d0', ridge: '#3f5450', tall: 0.72, clouds: 0.85, night: 0, city: 0, high: 0.3 }, look: DAY, a: '#5c6636', b: '#7d7844', edge: '#857d68', road: '#7f8182', rain: 1, wet: 1, fog: 0.02, mist: '#8b9a9c' },
  { sky: '#2a2a38', above: '#5a6c94', below: '#3a3028', sun: '#9fb4e0', ambient: 1.5, power: 1.1, air: { top: '#060b18', middle: '#131c32', horizon: '#4a3f46', sun: '#cfd8ea', ridge: '#12141c', tall: 0.12, clouds: 0.4, night: 1, city: 1, high: 0.3 }, look: NIGHT, a: '#4c4c4a', b: '#565450', edge: '#5e5c58', road: '#6a6a6c', rain: 1, wet: 1, fog: 0.018, mist: '#232838' },
  { sky: '#d5dde4', above: '#e2ecf6', below: '#a9b4c0', sun: '#fff2e0', ambient: 1.05, power: 2.5, air: { top: '#5c86b0', middle: '#a3bfd4', horizon: '#dde4ea', sun: '#fff2dc', ridge: '#8b9fb4', tall: 0.95, clouds: 0.6, night: 0, city: 0, high: 0.25 }, look: { ...DAY, exposure: 0.76 }, a: '#e4e9ee', b: '#cdd6de', edge: '#a9acae', road: '#77797c', rain: 0, wet: 0.6, fog: 0.014, mist: '#b9c6d2' },
  { sky: '#1c222c', above: '#4a5a78', below: '#30261e', sun: '#8ea6d6', ambient: 1.5, power: 1, air: { top: '#04070e', middle: '#0c1422', horizon: '#3a3230', sun: '#cfd8ea', ridge: '#0c0f16', tall: 0.2, clouds: 0.25, night: 1, city: 0.7, high: 0.5 }, look: NIGHT, a: '#4a423a', b: '#554a40', edge: '#5a544c', road: '#4c4d50', rain: 1, wet: 1, fog: 0.016, mist: '#1c2230' },
];
export const MOODS: readonly Mood[] = LANDS;

const smooth = (from: number, to: number, x: number) => {
  const t = clamp((x - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Metros más allá del asfalto en los que el terreno tiene un vértice. */
const OUT = [0.5, 2.6, 5, 8.5, 13, 19, 27, 38, 54, 78, 112] as const;
/** Altura del terreno sobre la carretera. */
function relief(place: number, id: number, side: number, d: number) {
  const rough = fbm(id * 0.17 + 300 + place * 40, d * 0.06 + side * 9 + 50, 4) - 0.5;
  const base = -0.22 * smooth(0.5, 4, d) + (noise(id * 0.9 + 90, d + side * 30) - 0.5) * 0.16 * smooth(3, 8, d);
  if (place === 0) return side < 0 ? base - smooth(10, 34, d) * 7.5 + rough * smooth(5, 20, d) * 1.4 : base + rough * 7 * smooth(6, 40, d) + smooth(40, 112, d) * 11;
  if (place === 1) return base + rough * 9 * smooth(6, 45, d) + smooth(50, 112, d) * 7;
  if (place === 2) return base + rough * 11 * smooth(6, 45, d) + smooth(16, 112, d) * 17;
  if (place === 4) return side > 0 ? base + smooth(5, 75, d) * 34 + rough * 14 * smooth(6, 40, d) : base - smooth(8, 70, d) * 20 + rough * 9 * smooth(6, 40, d);
  return base * 0.3;
}

/** Cinta de triángulos que se rehace en cada fotograma. */
class Ribbon {
  readonly mesh: Mesh;
  readonly spots: Float32Array;
  readonly tints: Float32Array;
  readonly uv: Float32Array;
  private readonly normals: Float32Array;
  constructor(readonly rows: number, readonly cols: number, material: Material) {
    const count = rows * cols;
    [this.spots, this.tints, this.normals, this.uv] = [new Float32Array(count * 3), new Float32Array(count * 3), new Float32Array(count * 3), new Float32Array(count * 2)];
    const geometry = new BufferGeometry();
    for (const [name, array, size] of [['position', this.spots, 3], ['color', this.tints, 3], ['normal', this.normals, 3], ['uv', this.uv, 2]] as const) geometry.setAttribute(name, new BufferAttribute(array, size).setUsage(DynamicDrawUsage));
    const index: number[] = [];
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
      const i = r * cols + c;
      index.push(i, i + 1, i + cols, i + 1, i + cols + 1, i + cols);
    }
    geometry.setIndex(index);
    this.mesh = new Mesh(geometry, material);
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }
  set(row: number, col: number, x: number, y: number, z: number, u: number, v: number, tint: Color) {
    const i = row * this.cols + col;
    this.spots.set([x, y, z], i * 3);
    this.uv.set([u, v], i * 2);
    this.tints.set([tint.r, tint.g, tint.b], i * 3);
  }
  done() {
    const { spots, normals, rows, cols } = this;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const at = (i: number, j: number) => (Math.max(0, Math.min(rows - 1, i)) * cols + Math.max(0, Math.min(cols - 1, j))) * 3;
      const [l, k, f, b] = [at(r, c - 1), at(r, c + 1), at(r + 1, c), at(r - 1, c)];
      const [ax, ay, az] = [spots[k]! - spots[l]!, spots[k + 1]! - spots[l + 1]!, spots[k + 2]! - spots[l + 2]!];
      const [bx, by, bz] = [spots[f]! - spots[b]!, spots[f + 1]! - spots[b + 1]!, spots[f + 2]! - spots[b + 2]!];
      const [nx, ny, nz] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
      const size = Math.hypot(nx, ny, nz) || 1;
      normals.set([nx / size, ny / size, nz / size], at(r, c));
    }
    for (const name of ['position', 'color', 'normal', 'uv']) this.mesh.geometry.getAttribute(name).needsUpdate = true;
  }
}

const ROWS = 84;
const BACK = 4;
const LINE = 0.13;
const steel = (color: string, roughness = 0.5) => new MeshStandardMaterial({ color, metalness: 0.85, roughness, vertexColors: true });
const matte = (color: string, roughness = 0.85) => new MeshStandardMaterial({ color, roughness, vertexColors: true });
const glow = (power: number, opacity = 1) => new MeshBasicMaterial({ color: new Color(power, power, power), vertexColors: true, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
const sheet = (w: number, h: number, at: [number, number, number] = [0, 0, 0], turn: [number, number, number] = [0, 0, 0]) => piece(new PlaneGeometry(w, h), { at, turn }, true);
const lying = (radius: number) => piece(new CircleGeometry(radius, 32), { turn: [-Math.PI / 2, 0, 0] }, true);
const FACE = "'Barlow Condensed'";

const softDisc = (name: string, power: number) => print(name, 128, 128, (ctx) => {
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgb(255 255 255 / ${(1 - smooth(0, 1, i / 8)) * power})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
});
/** Vallas publicitarias de carretera. */
const POSTERS = [
  { id: 'radio', back: '#8f2a20', ink: '#f0e4cc', title: 'RADIO 84', line: '98.4 FM' },
  { id: 'motel', back: '#1f3f4a', ink: '#ecdcb8', title: 'MOTEL', line: '2 KM' },
] as const;
const poster = ({ id, back, ink, title, line }: (typeof POSTERS)[number]) => print(`valla-${id}`, 512, 256, (ctx) => {
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = ink;
  ctx.fillRect(0, 196, 512, 5);
  ctx.textBaseline = 'middle';
  ctx.font = `700 146px ${FACE}, Arial Narrow, sans-serif`;
  ctx.fillText(title, 26, 108);
  ctx.font = `600 44px ${FACE}, Arial Narrow, sans-serif`;
  ctx.fillText(line, 28, 228);
  ctx.globalAlpha = 0.12;
  for (let i = 0; i < 400; i++) ctx.fillRect((i * 97) % 512, (i * 61) % 256, 2, 8 + (i % 30));
}, `700 146px ${FACE}`);
/** Rótulos de neón del bulevar. */
const NEONS = [['HOTEL', '#ff5a3c', '#ffd9a0'], ['BAR', '#ffb03a', '#ff6a4a'], ['CINE', '#4ad0d8', '#f4f0e0'], ['24 H', '#f4e6c8', '#ff5a3c']] as const;
const neon = ([word, ink, frame]: (typeof NEONS)[number]) => print(`neon-${word}`, 128, 512, (ctx) => {
  ctx.fillStyle = '#0c0d10';
  ctx.fillRect(0, 0, 128, 512);
  ctx.strokeStyle = frame;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 108, 492);
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const letters = [...word].filter((c) => c !== ' ');
  ctx.font = `700 ${Math.min(130, 450 / letters.length)}px ${FACE}, Arial Narrow, sans-serif`;
  letters.forEach((c, i) => ctx.fillText(c, 64, 256 + (i - (letters.length - 1) / 2) * (460 / letters.length)));
}, `700 130px ${FACE}`);
const cassette = () => print('cinta', 256, 160, (ctx) => {
  ctx.fillStyle = '#1d1e20';
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = '#e6dcc4';
  ctx.fillRect(18, 14, 220, 98);
  ctx.fillStyle = '#c4512c';
  ctx.fillRect(18, 34, 220, 9);
  ctx.fillStyle = '#d9a03a';
  ctx.fillRect(18, 45, 220, 5);
  ctx.fillStyle = '#17181a';
  ctx.fillRect(62, 58, 132, 38);
  ctx.fillStyle = '#ece6da';
  for (const x of [82, 174]) { ctx.beginPath(); ctx.arc(x, 77, 13, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#17181a';
  for (const x of [82, 174]) { ctx.beginPath(); ctx.arc(x, 77, 6, 0, Math.PI * 2); ctx.fill(); }
  ctx.font = `600 18px ${FACE}, Arial, sans-serif`;
  ctx.fillText('A   84', 28, 30);
}, `600 18px ${FACE}`);

/** Carretera, paisaje y tráfico alrededor de quien conduce, que está siempre en el origen. */
export class Highway extends StudioWorld {
  readonly bits;
  readonly cars = {} as Record<CarKind, Prop>;
  readonly towers: Prop[];
  readonly signs: Prop[];
  readonly boards: Prop[];
  /** De 0 (día) a 1 (noche). */
  night = 0;
  /** Lluvia que cae ahora mismo, de 0 a 1. */
  rainfall = 0;
  override readonly mirror = new Mirror();
  override readonly haze = new Haze();
  private readonly rain: Rain;
  private readonly all: Prop[];
  private readonly heaven = new Sky(395);
  private readonly road: Ribbon;
  private readonly marks: Ribbon[];
  private readonly land: Ribbon;
  private readonly sea: Ribbon;
  private readonly lit: { material: MeshStandardMaterial; day: number; night: number }[] = [];
  private readonly beams: SpotLight[];
  private readonly cache = new Map<number, Float32Array>();
  private frames: { x: number; z: number; a: number; y: number; w: number }[] = [];
  private base = 0;
  private part = 0;
  private floor = 0;
  private stage = { from: 0, to: 0, mix: 1 };
  private mirrored = -1;

  constructor() {
    super({ mood: LANDS[0]!, near: 90, far: 385, sun: [-13, 17, -14], shadow: 30, detail: 2048 });
    const s = this.scene;
    s.add(this.heaven.mesh);
    const [tar, dirt, foam, cliff] = [asphalt(), soil(), waves(), rockSkin()];
    this.road = new Ribbon(ROWS + 1, 5, this.mirror.wet(new MeshStandardMaterial({ map: tar.map, normalMap: tar.normalMap, roughnessMap: tar.roughnessMap, vertexColors: true, side: 2 }), [0.27, 0.2]));
    this.land = new Ribbon(ROWS + 1, OUT.length * 2, new MeshStandardMaterial({ map: dirt.map, normalMap: dirt.normalMap, roughness: 1, vertexColors: true, side: 2 }));
    const white = () => new MeshStandardMaterial({ roughness: 0.7, vertexColors: true, side: 2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.marks = [new Ribbon(ROWS + 1, 2, white()), new Ribbon(ROWS + 1, 2, white())];
    this.sea = new Ribbon(ROWS + 1, 6, new MeshPhysicalMaterial({ normalMap: foam.normalMap, roughness: 0.12, metalness: 0, envMapIntensity: 1.3, vertexColors: true, side: 2 }));
    for (const ribbon of [this.road, this.land, this.sea, ...this.marks]) s.add(ribbon.mesh);
    this.rain = new Rain(s);
    this.mirror.hidden.push(this.road.mesh, ...this.marks.map((mark) => mark.mesh), ...this.rain.meshes);
    this.beams = [-1, 1].map((side) => {
      const beam = new SpotLight('#ffe9c4', 0, 95, 0.36, 0.75, 1.1);
      beam.position.set(side * 0.6, 0.85, -2);
      beam.target.position.set(side * 1.6, -0.6, -26);
      s.add(beam, beam.target);
      return beam;
    });

    for (const kind of Object.keys(TRAFFIC) as CarKind[]) {
      const { layers, lights } = trafficLayers(kind);
      this.cars[kind] = new Prop(s, layers, kind === 'police' ? 3 : 14);
      this.lit.push({ material: lights[0], day: 0.35, night: 2.4 }, { material: lights[1], day: 0.3, night: 1.6 });
    }
    const building = (name: string, wall: string, glass: string, band: boolean) => {
      const skin = facade(name, wall, glass, band);
      for (const map of Object.values(skin) as Texture[]) map.repeat.set(1 / 26, 1 / 27);
      const material = new MeshStandardMaterial({ map: skin.map, emissiveMap: skin.lights, emissive: '#ffffff', emissiveIntensity: 0, roughnessMap: skin.shine, roughness: 1, vertexColors: true });
      this.lit.push({ material, day: 0, night: 0.6 });
      return material;
    };
    const roof = matte('#55534f');
    const top = (w: number, h: number, d: number): Piece[] => [slab(w + 0.5, 0.7, d + 0.5, 0.05, { at: [0, h, 0] }), slab(2.6, 1.9, 2.2, 0.05, { at: [w * 0.16, h + 1.1, 0] }), rod(0.04, 0.06, 5, { at: [-w * 0.3, h + 2.5, 0] }, 6), rod(0.8, 0.8, 1.5, { at: [-w * 0.2, h + 1.3, d * 0.2] }, 14)];
    this.towers = [
      new Prop(s, [{ pieces: [block(13, 28, 12, { at: [0, 14, 0] })], material: building('ladrillo', '#8a5a44', '#1a2226', false), tint: true }, { pieces: top(13, 28, 12), material: roof }], 44),
      new Prop(s, [{ pieces: [block(14, 44, 13, { at: [0, 22, 0] }), block(17, 9, 16, { at: [0, 4.5, 0] })], material: building('oficinas', '#8c8a84', '#1c2a34', true), tint: true }, { pieces: top(14, 44, 13), material: roof }], 44),
      new Prop(s, [{ pieces: [block(18, 15, 12, { at: [0, 7.5, 0] })], material: building('bloque', '#cfc4ae', '#26343a', false), tint: true }, { pieces: [...top(18, 15, 12), ...[1, 2, 3, 4].map((i) => slab(18.6, 0.18, 1.5, 0.04, { at: [0, i * 3.38 - 0.2, 6.6] }))], material: matte('#c8bfae') }], 44),
    ];
    this.signs = NEONS.map((kind) => new Prop(s, [
      { pieces: [sheet(1.9, 7.6, [0, 7.4, 0.27]), sheet(1.9, 7.6, [0, 7.4, -0.27], [0, Math.PI, 0])], material: new MeshBasicMaterial({ map: neon(kind), color: new Color(1.7, 1.7, 1.7) }), shadow: false },
      { pieces: [slab(2.1, 7.8, 0.5, 0.05, { at: [0, 7.4, 0] }), rod(0.14, 0.18, 4, { at: [0, 1.8, 0] })], material: steel('#2b2d31') },
    ], 14));
    this.boards = POSTERS.map((art) => {
      const print0 = new MeshStandardMaterial({ map: poster(art), roughness: 0.8, emissiveMap: poster(art), emissive: '#ffffff', emissiveIntensity: 0 });
      this.lit.push({ material: print0, day: 0, night: 0.5 });
      return new Prop(s, [
        { pieces: [sheet(8.4, 4.2, [0, 6.2, 0.16])], material: print0, shadow: false },
        { pieces: [slab(8.7, 4.5, 0.2, 0.03, { at: [0, 6.2, 0] }), ...[-2.6, 2.6].map((x) => rod(0.13, 0.15, 6.4, { at: [x, 2.6, -0.12] })), ...[-2.6, 0, 2.6].map((x) => strut([x, 3.9, 0.1], [x, 3.75, 1], 0.03)), slab(8.6, 0.05, 0.6, 0.01, { at: [0, 3.86, 0.4] })], material: steel('#5a5d60', 0.7) },
      ], 6);
    });
    const [palm, pine, white0] = [palmTree(), pineTree(false), pineTree(true)];
    const [needles, frost] = [foliage('pine'), foliage('frost')];
    const [blades, twigs] = [foliage('grass'), foliage('bush')];
    const cut = cottage();
    const arid = new MeshStandardMaterial({ map: cliff.map, normalMap: cliff.normalMap, roughness: 1, vertexColors: true });
    const lampGlow = glow(3.4);
    const pool = (name: string, power: number, color: string) => new MeshBasicMaterial({ map: softDisc(name, power), color, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, vertexColors: true });
    const tapeArt = new MeshStandardMaterial({ map: cassette(), roughness: 0.4, emissiveMap: cassette(), emissive: '#ffffff', emissiveIntensity: 0.12 });
    const cabinLight = new MeshStandardMaterial({ color: '#1d2327', roughness: 0.1, emissive: '#ffb765', emissiveIntensity: 0.9, vertexColors: true });
    this.bits = {
      palm: new Prop(s, [{ pieces: palm.trunk, material: wood() }, { pieces: palm.leaves, material: foliage('palm'), tint: true }], 60),
      pine: new Prop(s, [{ pieces: pine.trunk, material: wood() }, { pieces: pine.leaves, material: needles, tint: true }], 190),
      snowpine: new Prop(s, [{ pieces: white0.trunk, material: wood() }, { pieces: white0.leaves, material: frost, tint: true }], 190),
      grass: new Prop(s, [{ pieces: tuft('grass'), material: blades, tint: true }], 620),
      bush: new Prop(s, [{ pieces: tuft('bush'), material: twigs, tint: true }], 160),
      cactus: new Prop(s, [{ pieces: saguaro(), material: matte('#56683c'), tint: true }], 40),
      mesa: new Prop(s, [{ pieces: butte(), material: arid, tint: true }], 14),
      boulder: new Prop(s, [{ pieces: boulders(), material: arid, tint: true }], 60),
      lamp: new Prop(s, [{ pieces: [rod(0.07, 0.12, 8.4, { at: [0, 4.2, 0] }, 10), strut([0, 8.35, 0], [2.3, 8.75, 0], 0.045), slab(0.85, 0.12, 0.3, 0.05, { at: [2.5, 8.75, 0] })], material: steel('#6c7074', 0.55) }, { pieces: [slab(0.62, 0.05, 0.22, 0.02, { at: [2.5, 8.68, 0], color: '#ffc27a' })], material: lampGlow, shadow: false }], 44),
      pool: new Prop(s, [{ pieces: [lying(6.5)], material: pool('charco-luz', 0.18, '#ffb066'), shadow: false }], 44),
      shade: new Prop(s, [{ pieces: [piece(new PlaneGeometry(1, 1), { turn: [-Math.PI / 2, 0, 0] }, true)], material: pool('sombra', 0.75, '#000000'), shadow: false }], 60),
      dash: new Prop(s, [{ pieces: [block(0.13, 0.012, 3.2)], material: white(), shadow: false }], 90),
      rail: new Prop(s, [{ pieces: [block(0.03, 0.1, 5.02, { at: [0, 0.76, 0] }), block(0.05, 0.1, 5.02, { at: [0.03, 0.66, 0] }), block(0.03, 0.1, 5.02, { at: [0, 0.56, 0] }), block(0.09, 0.95, 0.12, { at: [0.09, 0.3, 0] })], material: steel('#b4b8bb', 0.48) }], 170),
      post: new Prop(s, [{ pieces: [slab(0.12, 1.05, 0.05, 0.02, { at: [0, 0.5, 0] }), block(0.124, 0.22, 0.054, { at: [0, 0.82, 0], color: '#17181a' })], material: matte('#e4e2da') }, { pieces: [block(0.06, 0.14, 0.06, { at: [0, 0.82, 0], color: '#ff7a2a' })], material: glow(1.2), shadow: false }], 40),
      tape: new Prop(s, [{ pieces: [sheet(1.12, 0.7, [0, 0, 0.071]), sheet(1.12, 0.7, [0, 0, -0.071], [0, Math.PI, 0])], material: tapeArt, shadow: false }, { pieces: [slab(1.16, 0.74, 0.135, 0.03)], material: matte('#1d1e20', 0.35) }], 90),
      can: new Prop(s, [{ pieces: [turned([[0, -0.62], [0.24, -0.62], [0.27, -0.56], [0.27, 0.36], [0.2, 0.52], [0.09, 0.58], [0.09, 0.7], [0, 0.7]], {}, 32)], material: new MeshPhysicalMaterial({ color: '#1f5f9c', metalness: 0.6, roughness: 0.28, clearcoat: 1, vertexColors: true }) }, { pieces: [rod(0.05, 0.05, 0.16, { at: [0, 0.77, 0] }), rod(0.12, 0.12, 0.04, { at: [0, 0.87, 0] }, 12), rod(0.273, 0.273, 0.05, { at: [0, 0.22, 0] }, 32), rod(0.273, 0.273, 0.05, { at: [0, -0.34, 0] }, 32)], material: steel('#cfd2d4', 0.3) }], 12),
      booth: new Prop(s, [
        { pieces: [slab(1.5, 1.15, 2.6, 0.05, { at: [0, 0.85, 0] }), slab(1.7, 0.16, 2.9, 0.04, { at: [0, 2.72, 0] }), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => block(0.08, 1.3, 0.08, { at: [x * 0.7, 2.05, z * 1.25] })))], material: matte('#d9d6cc', 0.6) },
        { pieces: [block(1.42, 1.25, 2.46, { at: [0, 2.05, 0] })], material: new MeshPhysicalMaterial({ color: '#1b2429', roughness: 0.06, clearcoat: 1, vertexColors: true }) },
        { pieces: [slab(1.9, 0.3, 9, 0.12, { at: [0, 0.14, 1] }), rod(0.2, 0.2, 6.6, { at: [0, 3.2, -2.2] })], material: matte('#9b988f') },
        { pieces: [0, 1, 2, 3, 4].map((i) => slab(1.94, 0.31, 0.45, 0.1, { at: [0, 0.145, 5.3 - i * 0.46], color: i % 2 ? '#e6e2d6' : '#a8281e' })), material: matte('#ffffff') },
      ], 9),
      gate: new Prop(s, [
        { pieces: [slab(12.2, 0.9, 6.4, 0.08, { at: [0, 6.7, 0] })], material: matte('#cfccc2', 0.6) },
        { pieces: [slab(12.24, 0.22, 6.44, 0.03, { at: [0, 6.32, 0] })], material: matte('#ffffff', 0.5), tint: true },
        { pieces: [-3, 0, 3].flatMap((x) => [block(1.7, 0.05, 0.3, { at: [x, 6.2, 1.6], color: '#fff0d4' }), block(1.7, 0.05, 0.3, { at: [x, 6.2, -1.4], color: '#fff0d4' })]), material: glow(2), shadow: false },
        { pieces: [slab(0.6, 0.6, 0.14, 0.04, { at: [0, 5.7, 3.1] })], material: glow(1.7), tint: true, shadow: false },
      ], 6),
      cabin: new Prop(s, [{ pieces: cut.walls, material: new MeshStandardMaterial({ color: '#7a5a3e', roughness: 0.95, vertexColors: true }) }, { pieces: cut.roof, material: matte('#4c443c'), tint: true }, { pieces: cut.windows, material: cabinLight }], 12),
      flag: new Prop(s, [
        { pieces: [...[-1, 1].flatMap((x) => [rod(0.16, 0.18, 8.6, { at: [x * 9.4, 4.3, 0] })]), block(18.8, 0.12, 0.12, { at: [0, 8.4, 0] }), block(18.8, 0.12, 0.12, { at: [0, 7.0, 0] }), ...Array.from({ length: 12 }, (_, i) => strut([-9.4 + i * 1.567, i % 2 ? 8.4 : 7, 0], [-9.4 + (i + 1) * 1.567, i % 2 ? 7 : 8.4, 0], 0.035))], material: steel('#8e9296', 0.5) },
        { pieces: Array.from({ length: 48 }, (_, i) => block(0.75, 0.42, 0.03, { at: [(i % 16) * 0.75 - 5.6, 8.15 - Math.floor(i / 16) * 0.42, 0.2], color: (i + Math.floor(i / 16)) % 2 ? '#16171a' : '#ece8dd' })), material: matte('#ffffff', 0.7) },
      ], 2),
      flame: new Prop(s, [{ pieces: [spike(0.055, 0.75, { at: [0, 0, 0.4], turn: [Math.PI / 2, 0, 0], color: '#4a9cff' }), spike(0.03, 0.4, { at: [0, 0, 0.22], turn: [Math.PI / 2, 0, 0], color: '#eaf4ff' })], material: glow(3, 0.75), shadow: false }], 6),
      beacon: new Prop(s, [{ pieces: [slab(0.44, 0.1, 0.2, 0.04)], material: glow(3.4), tint: true, shadow: false }], 4),
    };
    this.all = [...Object.values(this.bits), ...Object.values(this.cars), ...this.towers, ...this.signs, ...this.boards];
  }

  /** Ambiente entre dos sitios: cielo, luz, reflejos y revelado. */
  mood(from: number, to: number, mix: number, turn: number, time: number) {
    const [a, b] = [LANDS[from]!, LANDS[to]!];
    this.stage = { from, to, mix };
    this.blend(a, b, mix);
    this.heaven.set(a.air, b.air, mix, turn * 0.5, time);
    this.night = a.air.night * (1 - mix) + b.air.night * mix;
    this.look = Object.fromEntries((Object.keys(a.look) as (keyof Look)[]).map((key) => {
      const [p, q] = [a.look[key]!, b.look[key]!];
      return [key, typeof p === 'number' ? p * (1 - mix) + (q as number) * mix : mix < 0.5 ? p : q];
    })) as unknown as Look;
    const between = (key: 'rain' | 'wet' | 'fog') => a[key] * (1 - mix) + b[key] * mix;
    this.rainfall = between('rain');
    const { uniforms } = this.mirror;
    uniforms.wetness.value = between('wet');
    uniforms.rainfall.value = this.rainfall;
    uniforms.rainTime.value = time % 600;
    const { haze } = this;
    haze.density = between('fog');
    haze.color.set(a.mist).lerp(new Color(b.mist), mix);
    haze.sun.copy(this.sun.color).multiplyScalar(1 - this.night * 0.92);
    haze.toSun.set(-0.42, 0.12 + (a.air.high * (1 - mix) + b.air.high * mix) * 0.5, -1).normalize();
    for (const { material, day, night } of this.lit) material.emissiveIntensity = day + (night - day) * this.night;
    for (const beam of this.beams) beam.intensity = this.night * 15;
    const now = mix > 0.5 ? to : from;
    if (this.mirrored === now) return;
    this.mirrored = now;
    const { air } = LANDS[now]!;
    this.surroundings?.traverse((item) => item instanceof Mesh && (item.geometry.dispose(), (item.material as Material).dispose()));
    this.surroundings = studio(dome(air.top, air.horizon, LANDS[now]!.a, air.night ? 0.55 : 0.75), air.night
      ? [[[-40, 60, -10], 10, 70, '#ffc080', 3], [[40, 60, -10], 10, 70, '#ffc080', 3], [[0, 20, 90], 120, 8, '#ff9a5a', 0.6]]
      : [[[-60, 40, -60], 22, 22, air.sun, 9]]);
    this.reflection += 1;
  }

  /** Punto de la carretera a `ahead` metros y `lateral` del centro, visto desde el coche. */
  at(ahead: number, lateral: number) {
    const f = ahead / SEG + this.part + BACK;
    const i = Math.max(0, Math.min(this.frames.length - 2, Math.floor(f)));
    const t = f - i;
    const [p, q] = [this.frames[i]!, this.frames[i + 1]!];
    const a = p.a + (q.a - p.a) * t;
    return { x: p.x + (q.x - p.x) * t + Math.cos(a) * lateral, y: p.y + (q.y - p.y) * t, z: p.z + (q.z - p.z) * t + Math.sin(a) * lateral, ry: -a };
  }
  /** Alturas del terreno en un tramo, a los dos lados. */
  private heights(place: number, id: number) {
    const key = place * 1e6 + id + 10;
    let row = this.cache.get(key);
    if (!row) {
      if (this.cache.size > 700) this.cache.clear();
      row = Float32Array.from([-1, 1].flatMap((side) => OUT.map((d) => relief(place, id, side, d))));
      this.cache.set(key, row);
    }
    return row;
  }
  private lift(id: number, side: number, i: number) {
    const { from, to, mix } = this.stage;
    const k = (side < 0 ? 0 : OUT.length) + i;
    const b = this.heights(to, id)[k]!;
    return mix >= 1 ? b : this.heights(from, id)[k]! * (1 - mix) + b * mix;
  }
  /** Punto del terreno a `d` metros del borde del asfalto, en el tramo `n`. */
  ground(n: number, ahead: number, half: number, side: number, d: number) {
    const p = this.at(ahead, side * (half + d));
    const i = Math.max(0, Math.min(OUT.length - 2, OUT.findIndex((o) => o > d) - 1));
    const t = clamp((d - OUT[i]!) / (OUT[i + 1]! - OUT[i]!), 0, 1);
    return { ...p, y: p.y + this.lift(n, side, i) * (1 - t) + this.lift(n, side, i + 1) * t };
  }

  /** Rehace la cinta de asfalto y el terreno. */
  shape(drive: Drive, from: number, to: number, mix: number, time: number) {
    this.base = Math.floor(drive.z / SEG);
    this.part = drive.z / SEG - this.base;
    this.floor = drive.height(drive.z);
    const own = Math.max(0, this.base);
    this.frames = [];
    // Hacia delante desde el coche, y un poco hacia atrás.
    let [a, x, z] = [-drive.segment(own).curve * this.part * SEG, 0, this.part * SEG];
    const put = (n: number) => ({ x, z, a, y: (n < 0 ? drive.segment(0).y : drive.segment(n).y) - this.floor, w: drive.width(n * SEG) });
    for (let k = 0; k <= ROWS - BACK; k++) {
      const n = this.base + k;
      this.frames.push(put(n));
      x += Math.sin(a) * SEG;
      z -= Math.cos(a) * SEG;
      a += drive.segment(n).curve * SEG;
    }
    for (let k = 1; k <= BACK; k++) {
      const first = this.frames[0]!;
      const n = this.base - k;
      const back = first.a - (n < 0 ? 0 : drive.segment(n).curve * SEG);
      this.frames.unshift({ x: first.x - Math.sin(back) * SEG, z: first.z + Math.cos(back) * SEG, a: back, y: (n < 0 ? drive.segment(0).y : drive.segment(n).y) - this.floor, w: drive.width(n * SEG) });
    }
    const color = (key: 'a' | 'b' | 'edge' | 'road') => new Color(LANDS[from]![key]).lerp(new Color(LANDS[to]![key]), mix);
    const [near, far, edge, road, chalk, tint] = [color('a'), color('b'), color('edge'), color('road'), new Color('#d9d6cc'), new Color()];
    const wet = to === 0 ? mix : from === 0 ? 1 - mix : 0;
    this.sea.mesh.visible = wet > 0.02;
    const [deep, shallow] = [new Color('#0f3a48'), new Color('#2f7074')];
    (this.sea.mesh.material as MeshPhysicalMaterial).normalMap!.offset.set(time * 0.012, time * 0.02);
    this.frames.forEach((f, r) => {
      const id = this.base - BACK + r;
      const v = (((id % 40) + 40) % 40) * SEG;
      const line = (((this.base - BACK) % 40) + 40) % 40 * SEG + r * SEG;
      const [cos, sin] = [Math.cos(f.a), Math.sin(f.a)];
      for (let c = 0; c < 5; c++) {
        const lateral = (c / 2 - 1) * (f.w + 0.55);
        this.road.set(r, c, f.x + cos * lateral, f.y, f.z + sin * lateral, lateral / 3.74 + 0.5, line / 8, tint.copy(road).multiplyScalar(0.94 + noise(id * 0.2 + 40, 3) * 0.12));
      }
      this.marks.forEach((mark, k) => {
        for (let c = 0; c < 2; c++) {
          const lateral = (k ? 1 : -1) * (f.w - 0.18) + (c - 0.5) * LINE;
          mark.set(r, c, f.x + cos * lateral, f.y + 0.008, f.z + sin * lateral, c, v, tint.copy(chalk).multiplyScalar(0.8 + noise(id * 0.7 + 9, k + 4) * 0.25));
        }
      });
      for (let c = 0; c < OUT.length * 2; c++) {
        const side = c < OUT.length ? -1 : 1;
        const i = side < 0 ? OUT.length - 1 - c : c - OUT.length;
        const d = OUT[i]!;
        const lateral = side * (f.w + d);
        const high = this.lift(id, side, i);
        tint.copy(near).lerp(far, clamp(fbm(id * 0.23 + 60, d * 0.09 + side * 20 + 40, 2) * 2.4 - 0.7, 0, 1)).lerp(edge, 1 - smooth(1.5, 6, d));
        if (wet > 0 && side < 0) tint.multiplyScalar(1 - wet * 0.35 * smooth(17, 24, d));
        this.land.set(r, c, f.x + cos * lateral, f.y + (i ? high : -0.03), f.z + sin * lateral, lateral / 6, line / 5, tint);
      }
      if (wet > 0.02) for (let c = 0; c < 6; c++) {
        const lateral = -(f.w + [330, 170, 90, 48, 28, 17][c]!);
        this.sea.set(r, c, f.x + cos * lateral, f.y - 3.4 - (1 - wet) * 9, f.z + sin * lateral, lateral / 22, line / 20, tint.copy(deep).lerp(shallow, c / 5));
      }
    });
    for (const ribbon of [this.road, this.land, this.sea, ...this.marks]) ribbon.done();
  }

  /** Lluvia y niebla de este fotograma. `z`: metros recorridos; `speed`: velocidad del coche. */
  weather(z: number, speed: number, time: number) {
    this.haze.drift.set(time * 0.6, 0, -z);
    this.rain.update(this.camera, { amount: this.rainfall, time, speed: [0, 0, speed], travel: [0, 0, z], color: this.night > 0.5 ? '#8d9ab0' : '#dfe6ec' });
  }

  /** Luces de verdad delante del coche propio. */
  headlights(x: number, y: number, turn: number) {
    for (const side of [-0.6, 0.6]) this.haze.lamp(x + side, y + 0.68, -2.1, '#ffe2b4', this.night * 5, 42, [Math.sin(turn) + side * 0.05, -0.03, -1], 0.955);
    this.beams.forEach((beam, i) => {
      const side = i ? 1 : -1;
      beam.position.set(x + side * 0.6, y + 0.85, -2);
      beam.target.position.set(x + side * 1.8 + Math.sin(turn) * 20, y - 0.9, -22);
    });
  }

  begin() {
    this.haze.begin();
    for (const prop of this.all) prop.begin();
  }
  flush() {
    this.heaven.mesh.position.copy(this.camera.position).setY(this.camera.position.y * 0.2);
    for (const prop of this.all) prop.flush();
  }
}

const GREENS = ['#ffffff', '#e4e8d2', '#cfd8bc', '#f0e6cc'] as const;
/** Lo que hay a los lados en cada sitio. `grow` hace que asome al llegar. */
export function roadside(world: Highway, place: number, n: number, ahead: number, half: number, grow: number) {
  const { bits } = world;
  const rand = (k: number) => {
    const v = Math.sin(n * 12.9898 + k * 78.233 + place * 3.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const plaza = half > HALF + 1.5;
  for (const side of [-1, 1]) {
    const r = rand(side);
    const spot = (d: number) => world.ground(n, ahead, half, side, d);
    const wide = 7 + rand(side + 4) * 26;
    const s = grow * (0.8 + rand(side + 8) * 0.45);
    const turn = r * 6;
    const green = GREENS[Math.floor(rand(side + 12) * 4)]!;
    if (place !== 3 && place !== 5) for (let i = 0; i < (ahead < 130 ? 5 : 2); i++) {
      const d = 2.4 + rand(side * 5 + i * 3 + 20) ** 1.6 * 15;
      if (place === 0 && side < 0 && d > 11) continue;
      const p = spot(d);
      bits.grass.put(p.x + rand(i + 31) * 2, p.y, p.z + rand(i + 41) * 3, { s: grow * (0.6 + rand(i + 51) * 0.7), ry: i + turn, color: ['#cfc08e', '#c9a070', '#77824c', '', '#a8a48e'][place]! });
    }
    if (place === 0) {
      if (n % 5 === 0) {
        const p = spot(4.6 + rand(side + 3));
        bits.palm.put(p.x, p.y, p.z, { s: s * 1.05, ry: turn, color: green });
      } else if (r < 0.34 && (side > 0 || wide < 12)) {
        const p = spot(wide);
        bits.bush.put(p.x, p.y, p.z, { s, ry: turn, color: '#c2c89a' });
      }
      if (side > 0 && n % 9 === 4 && r < 0.6) {
        const p = spot(42);
        world.towers[2]!.put(p.x, p.y - 2, p.z, { s: grow, ry: p.ry - Math.PI / 2 + 0.3, color: ['#ffffff', '#f0dcc4', '#e6e8e6'][n % 3]! });
      }
    } else if (place === 1) {
      if (r < 0.24) { const p = spot(wide); bits.cactus.put(p.x, p.y, p.z, { s: s * 1.1, ry: turn, color: green }); }
      else if (r < 0.52) { const p = spot(wide * 0.8); bits.bush.put(p.x, p.y, p.z, { s: s * 0.6, ry: turn, color: '#cdb98a' }); }
      else if (r < 0.66) { const p = spot(wide); bits.boulder.put(p.x, p.y, p.z, { s, ry: turn, color: '#d9a27c' }); }
      else if (r > 0.955) { const p = spot(100); bits.mesa.put(p.x, p.y - 2, p.z, { s: s * 1.5, sy: 1.1, ry: turn, color: '#c98a64' }); }
    } else if (place === 2 || place === 4) {
      const tree = bits[place === 2 ? 'pine' : 'snowpine'];
      for (let i = 0; i < 2; i++) if (rand(side + i * 7 + 60) < 0.62) {
        const p = spot(7 + rand(side + i * 5 + 70) * 34);
        tree.put(p.x, p.y, p.z + rand(i + 80) * 3, { s: s * (1 + i * 0.25), ry: turn + i, color: place === 2 ? green : '#f4f8ff' });
      }
      if (r < 0.12) { const p = spot(5 + r * 30); bits.boulder.put(p.x, p.y, p.z, { s: s * 0.8, ry: turn, color: place === 2 ? '#8f8c84' : '#ffffff' }); }
      if (r > 0.965) { const p = spot(24); bits.cabin.put(p.x, p.y, p.z, { s: grow, ry: p.ry - side * 0.9, color: place === 2 ? '#ffffff' : '#e8eef4' }); }
    } else {
      if (n % 8 === (side > 0 ? 0 : 4)) {
        const p = spot(2);
        bits.lamp.put(p.x, p.y, p.z, { s: grow, ry: p.ry + (side > 0 ? Math.PI : 0) });
        const q = world.at(ahead, side * (half - 0.8));
        bits.pool.put(q.x, q.y + 0.02, q.z, { s: grow });
        if (ahead > -8 && ahead < 75) world.haze.lamp(q.x, q.y + 8, q.z, '#ffb468', 11, 15, [0, -1, 0], 0.45);
      }
      const every = place === 3 ? 4 : 6;
      if (n % every === (side > 0 ? 0 : 2)) {
        const p = spot(place === 3 ? 12 + rand(side + 4) * 6 : 24 + rand(side + 4) * 12);
        const kind = place === 5 ? 2 : Math.floor(rand(side + 2) * 3);
        world.towers[kind]!.put(p.x, p.y - 0.5, p.z, { s: grow, sy: 0.75 + rand(side + 6) * 0.6, ry: p.ry - (side * Math.PI) / 2, color: ['#ffffff', '#d8d2c8', '#c4ccd2', '#e0cdb8'][Math.floor(r * 4)]! });
      }
      if (place === 5 && n % 5 === (side > 0 ? 1 : 3)) {
        const p = spot(5 + rand(side + 9) * 5);
        world.signs[Math.floor(r * 4)]!.put(p.x, p.y, p.z, { s: s * 1.1, ry: p.ry - side * 0.2 });
      }
      if (place === 5 && n % 7 === 3) { const p = spot(3.6); bits.palm.put(p.x, p.y, p.z, { s, ry: turn, color: '#c8c8b0' }); }
    }
    if ((n + side * 11) % 46 === 0) {
      const p = spot(9);
      world.boards[side > 0 ? 0 : 1]!.put(p.x, p.y, p.z, { s: grow, ry: p.ry - side * 0.32 });
    }
    if (!plaza && (place === 4 || place === 3 || (place === 0 && side < 0) || Math.floor(n / 26) % 3 === 0)) {
      const p = world.at(ahead, side * (half + 1.3));
      bits.rail.put(p.x, p.y, p.z, { ry: p.ry + (side < 0 ? Math.PI : 0) });
    } else if (n % 6 === 0) {
      const p = spot(1.4);
      bits.post.put(p.x, p.y, p.z, { ry: p.ry });
    }
  }
  if (half < HALF + 1 && n % 2 === 0) for (const lane of [-1.87, 1.87]) {
    const p = world.at(ahead, lane);
    bits.dash.put(p.x, p.y + 0.004, p.z, { ry: p.ry });
  }
}
