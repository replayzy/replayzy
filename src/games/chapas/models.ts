import { BufferAttribute, BufferGeometry, CircleGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, RingGeometry, Shape, ShapeGeometry } from 'three';
import { clamp } from '@/game-kit/math';
import { bright } from '@/game-kit/three';
import type { Mood } from '@/game-kit/three';
import { blendTone, block, dome, fbm, noise, orb, piece, print, Prop, rod, slab, stone, studio, StudioWorld, surface, tone, turned } from '@/game-kit/studio';
import type { Look, Piece } from '@/game-kit/studio';
import { FIELD } from './sim';

/** Metros de juego por unidad del campo. */
export const K = 0.16;
export const MOODS: readonly Mood[] = [
  { sky: '#0f0906', above: '#ffd9ae', below: '#5a3520', sun: '#ffd3a0', ambient: 0.75, power: 3.3 },
  { sky: '#5d6a6c', above: '#dcebf5', below: '#7a7466', sun: '#fff3dc', ambient: 0.9, power: 3.5 },
  { sky: '#7a6248', above: '#ffe6c4', below: '#8a6a48', sun: '#ffd9a2', ambient: 0.8, power: 3.7 },
  { sky: '#050608', above: '#c4d0e6', below: '#2a2420', sun: '#fff0d8', ambient: 0.75, power: 4 },
];
/** Madera de la mesa y del borde, y luz que la rodea, en cada bar. */
export const TABLES = [
  { name: 'El bar de siempre', wood: '#a87a52', rim: '#4a2918', shine: 0.32 },
  { name: 'La terraza', wood: '#b9a78c', rim: '#5d6e70', shine: 0.62 },
  { name: 'El chiringuito', wood: '#c79a62', rim: '#7a5232', shine: 0.7 },
  { name: 'La gran final', wood: '#7d5a42', rim: '#a87f3a', shine: 0.2 },
] as const;
const LOOKS: readonly Look[] = [
  { exposure: 1.02, bloom: 0.1, threshold: 1.2, vignette: 0.5, grain: 0.04, contrast: 1.07, saturation: 0.96 },
  { exposure: 0.82, bloom: 0.12, threshold: 1, vignette: 0.36, grain: 0.035, contrast: 1.06, saturation: 0.92 },
  { exposure: 0.8, bloom: 0.14, threshold: 1, vignette: 0.42, grain: 0.035, contrast: 1.06, saturation: 0.95 },
  { exposure: 1.12, bloom: 0.12, threshold: 1.2, vignette: 0.55, grain: 0.045, contrast: 1.1, saturation: 0.94 },
];

const timber = () => {
  const made = surface('chapas-madera', {
    size: 1024, depth: 3,
    // Cuatro tablas por baldosa; la veta corre a lo largo y se curva cerca de los nudos.
    height: (u, v) => {
      const plank = Math.floor(v * 4);
      const seam = Math.min((v * 4) % 1, 1 - ((v * 4) % 1));
      const bend = (noise(u * 3, v * 8 + plank * 5, plank, 0) - 0.5) * 0.02 * Math.min(1, Math.min(u, 1 - u) * 8);
      const grain = fbm(u * 4, (v + bend) * 120, 3, { z: plank * 3, period: 0 }) * 0.4 + noise(u * 6, (v + bend) * 34, plank * 7) * 0.6;
      const edge = Math.min(u, 1 - u) * 12;
      const same = edge < 1 ? grain * edge + 0.5 * (1 - edge) : grain;
      return seam < 0.012 ? 0 : 0.55 + same * 0.3;
    },
    color: (u, v, h) => {
      const plank = Math.floor(v * 4);
      const shade = 0.72 + noise(plank * 3.3, 4.2, 1) * 0.34;
      const c = blendTone(tone('#5a4030'), tone('#e4cdb0'), clamp((h - 0.55) * 3.3, 0, 1));
      const worn = 0.9 + (fbm(u * 5, v * 5, 4, { period: 5 }) - 0.5) * 0.35;
      return h < 0.2 ? [0.1, 0.07, 0.05] : [c[0] * shade * worn, c[1] * shade * worn, c[2] * shade * worn];
    },
    rough: (u, v, h) => 0.7 + (fbm(u * 7, v * 7, 5, { z: 8, period: 7 }) - 0.5) * 0.9 - (h - 0.6) * 0.4,
  });
  for (const map of [made.map, made.normalMap, made.roughnessMap]) map?.repeat.set(1 / 9, 1 / 9);
  return made;
};
const speckle = () => surface('chapas-corcho', {
  size: 256, depth: 6, height: (u, v) => fbm(u * 22, v * 22, 3, { period: 22 }),
  color: (u, v, h) => blendTone(tone('#7a5030'), tone('#d8ae78'), clamp((h - 0.3) * 2.4 + noise(u * 9, v * 9, 3, 9) * 0.3, 0, 1)),
});
const paper = () => surface('chapas-papel', { size: 256, depth: 2, height: (u, v) => fbm(u * 30, v * 30, 3, { period: 30 }) * 0.6 + (Math.sin(u * 200) + Math.sin(v * 200)) * 0.05 });
const chalk = () => surface('chapas-tiza', { size: 256, height: (u, v) => fbm(u * 16, v * 16, 4, { period: 16, gain: 0.7 }), color: (_, __, h) => [clamp((h - 0.16) * 3.4, 0, 1), clamp((h - 0.16) * 3.4, 0, 1), clamp((h - 0.16) * 3.4, 0, 1)] });
const skin = () => surface('chapas-garbanzo', { size: 256, depth: 7, height: (u, v) => fbm(u * 7, v * 7, 5, { period: 7, gain: 0.6 }), color: (_, __, h) => blendTone(tone('#a87c48'), tone('#ecd2a0'), clamp((h - 0.25) * 2, 0, 1)) });

/** Tapón corona de verdad: 21 dientes, hombro curvo y falda abierta. */
function crown(): Piece {
  const [turns, teeth] = [168, 21];
  const profile = [[0, 0.265, 0], [0.3, 0.265, 0], [0.47, 0.262, 0], [0.525, 0.25, 0], [0.558, 0.222, 0.1], [0.578, 0.17, 0.45], [0.598, 0.1, 0.8], [0.626, 0.025, 1], [0.616, 0.012, 1], [0.585, 0.06, 0.9]] as const;
  const [spots, index] = [[] as number[], [] as number[]];
  profile.forEach(([radius, y, flute], j) => {
    for (let i = 0; i <= turns; i++) {
      const a = (i / turns) * Math.PI * 2;
      const wave = Math.sin(a * teeth);
      const r = radius + flute * 0.034 * wave;
      spots.push(Math.sin(a) * r, y, Math.cos(a) * r);
      const n = j * (turns + 1) + i;
      if (j && i < turns) index.push(n - turns - 1, n, n - turns, n - turns, n, n + 1);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(spots), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return piece(geometry);
}

/** Litografía de la chapa: nombre en arco, cerco y dibujo central. */
function litho(name: string, base: string, ink: string, design: number) {
  const face = "400 76px 'Bevan'";
  return print(`chapa-${name}-${base}`, 512, 512, (ctx) => {
    const disc = (r: number, fill: string) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.fill();
    };
    disc(256, base);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(256, 256, 236, 0, Math.PI * 2);
    ctx.stroke();
    disc(136, ink);
    ctx.save();
    ctx.beginPath();
    ctx.arc(256, 256, 122, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = base;
    if (design === 0) ctx.fillRect(120, 226, 272, 60);
    else if (design === 1) for (const x of [150, 214, 278, 342]) ctx.fillRect(x, 120, 30, 272);
    else if (design === 2) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) ctx.lineTo(256 + Math.sin((i * Math.PI) / 5) * (i % 2 ? 42 : 104), 262 - Math.cos((i * Math.PI) / 5) * (i % 2 ? 42 : 104));
      ctx.fill();
    } else if (design === 3) {
      ctx.translate(256, 256);
      ctx.rotate(-0.6);
      for (const y of [-74, -14, 46]) ctx.fillRect(-160, y, 320, 28);
    } else {
      ctx.font = "400 190px 'Bevan', Georgia, serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(name[0]!, 256, 266);
    }
    ctx.restore();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const arc = (words: string, size: number, side: 1 | -1) => {
      ctx.font = `400 ${size}px 'Bevan', Georgia, serif`;
      const wide = [...words].map((letter) => ctx.measureText(letter).width + size * 0.06);
      const total = wide.reduce((sum, w) => sum + w, 0);
      let at = -total / 2;
      [...words].forEach((letter, i) => {
        const a = ((at + wide[i]! / 2) / 185) * side;
        at += wide[i]!;
        ctx.save();
        ctx.translate(256 + Math.sin(a) * 185, 256 - side * Math.cos(a) * 185);
        ctx.rotate(a);
        ctx.fillText(letter, 0, 0);
        ctx.restore();
      });
    };
    arc(name, Math.min(66, 760 / name.length), 1);
    arc('· 84 ·', 40, -1);
  }, face);
}
/** Colores de cada refresco: chapa y tinta. */
export const SODAS: readonly (readonly [string, string])[] = [
  ['#d9b92c', '#2f4a23'], ['#cf6a1e', '#f6ead2'], ['#3f86a8', '#f2f0e8'], ['#4a2a1a', '#e2bd7a'], ['#233f73', '#efe6cf'], ['#e6dcc4', '#6a3f22'], ['#4c9a94', '#f1eee2'], ['#4e1f38', '#e6d3b0'],
  ['#2c1712', '#d8b878'], ['#c98a94', '#4a2028'], ['#8a5a30', '#f0e2c4'], ['#b8842a', '#2a1a10'], ['#a9bcc4', '#1f3a56'], ['#7c1a28', '#f0dcb4'], ['#d7dfe0', '#205a78'], ['#c49a34', '#3a230f'],
];

const flat = (geometry: BufferGeometry, own = true) => piece(geometry, { turn: [-Math.PI / 2, 0, 0] }, own);
/** Charco: círculo de borde irregular. */
function puddle() {
  const shape = new Shape();
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r = 0.98 + (noise(Math.cos(a) * 1.4 + 5, Math.sin(a) * 1.4 + 5, 2) - 0.6) * 0.32;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return flat(new ShapeGeometry(shape));
}

export class Bar extends StudioWorld {
  readonly bits;
  constructor(zone: number, mine: { name: string; colors: readonly [string, string]; design: number }, foe: { name: string; soda: number }) {
    super({ mood: MOODS[zone]!, near: 60, far: 130, sun: zone === 1 || zone === 2 ? [-9, 12, -6] : [-5, 14, -7], shadow: 13, detail: 2048 });
    this.look = LOOKS[zone]!;
    const s = this.scene;
    const day = zone === 1 || zone === 2;
    this.surroundings = day
      ? studio(dome('#9fc0dc', '#e8e2d2', '#6a5a48', 0.9), [[[-60, 70, -40], 40, 40, '#fff4dc', 5]])
      : studio(dome('#1a100a', '#2c1a10', '#0c0705', 0.8), [[[-28, 60, -34], 20, 20, '#ffd9a0', 6], [[60, 24, -50], 14, 40, '#ff9a4a', 2.4], [[-70, 16, -20], 10, 34, '#a8c4d8', 1.4], [[0, 30, 90], 80, 14, '#ffcf98', 0.7]]);
    const table = TABLES[zone]!;
    const grain = timber();
    const wood = (color: string, rough: number) => new MeshPhysicalMaterial({ color, map: grain.map, normalMap: grain.normalMap, roughnessMap: grain.roughnessMap, roughness: rough + 0.45, envMapIntensity: 0.55, clearcoat: (1 - rough) * 0.3, clearcoatRoughness: 0.28 + rough * 0.4, vertexColors: true });
    const plain = (color: string, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });
    const [w, h] = [FIELD.width * K, FIELD.height * K];

    // Mesa, listones y líneas de tiza
    const goalSide = h / 2 - 1.9;
    const fixed = new Prop(s, [
      { pieces: [slab(34, 0.7, 25, 0.16, { at: [0, -0.35, 0] })], material: wood(table.wood, table.shine) },
      { pieces: [...[-1, 1].map((k) => slab(w + 0.62, 0.42, 0.3, 0.06, { at: [0, 0.2, k * (h / 2 + 0.15)] })), ...[-1, 1].flatMap((k) => [-1, 1].map((e) => slab(0.3, 0.42, goalSide, 0.06, { at: [k * (w / 2 + 0.15), 0.2, e * (h / 2 - goalSide / 2)] })))], material: wood(table.rim, Math.min(0.5, table.shine)) },
      { pieces: [-1, 1].flatMap((k) => [-1, 1].map((e) => rod(0.055, 0.055, 0.03, { at: [k * (w / 2 - 0.4), 0.415, e * (h / 2 + 0.15)] }, 16))), material: plain('#b89048', 0.3, 1) },
    ]);
    const stroke = 0.075;
    const lines: Piece[] = [block(stroke, 0.004, h), flat(new RingGeometry(9 * K - stroke / 2, 9 * K + stroke / 2, 72), false), ...[-1, 1].flatMap((k) => [block(stroke, 0.004, 32 * K, { at: [k * 36 * K, 0, 0] }), ...[-1, 1].map((e) => block(14 * K, 0.004, stroke, { at: [k * 43 * K, 0, e * 16 * K] })), block(stroke, 0.004, FIELD.goal * 2 * K, { at: [k * (w / 2 - 0.03), 0, 0] })]), flat(new CircleGeometry(0.1, 20), false)];
    const dusty = chalk();
    const marks = new Prop(s, [{ pieces: lines, shadow: false, material: new MeshStandardMaterial({ color: '#efe9dc', alphaMap: dusty.map, transparent: true, opacity: 0.86, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexColors: true }) }]);
    for (const prop of [fixed, marks]) prop.begin();
    fixed.put(0, 0, 0);
    marks.put(0, 0.006, 0);
    for (const prop of [fixed, marks]) prop.flush();
    if (!day) this.lamps();

    const enamel = () => new MeshPhysicalMaterial({ metalness: 0.45, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.12, vertexColors: true });
    const cap = (name: string, colors: readonly [string, string], design: number, max: number) => new Prop(s, [
      { pieces: [crown()], material: enamel(), tint: true },
      { pieces: [flat(new CircleGeometry(0.5, 64)).translate(0, 0.2665, 0)], shadow: true, material: new MeshPhysicalMaterial({ map: litho(name, colors[0], colors[1], design), metalness: 0.3, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.12, vertexColors: true }) },
    ], max);
    const glass = (color: string, opacity: number) => new MeshPhysicalMaterial({ color, transparent: true, opacity, roughness: 0.03, metalness: 0, clearcoat: 1, envMapIntensity: 1.6, side: 2, depthWrite: false, vertexColors: true });
    const cork = speckle();
    const card = paper();
    const shine = (opacity: number) => ({ material: bright(opacity), shadow: false, tint: true });
    const soda = SODAS[foe.soda]!;
    this.bits = {
      mine: cap(mine.name, mine.colors, mine.design, 16),
      foe: cap(foe.name, soda, (foe.soda * 3) % 5, 16),
      pea: new Prop(s, [{ pieces: [stone(0.355, 0.1, 4, 5), orb(0.085, { at: [0, 0.04, 0.33], scale: [0.9, 0.9, 1.2] })], material: new MeshStandardMaterial({ ...skinMaps(), roughness: 0.72, vertexColors: true }) }]),
      goal: new Prop(s, [
        { pieces: [slab(0.06, 0.64, 3.86, 0.02, { at: [1.08, 0.32, 0] }), ...[-1, 1].map((k) => slab(1.12, 0.64, 0.06, 0.02, { at: [0.54, 0.32, k * 1.9] })), block(1.1, 0.03, 3.8, { at: [0.54, 0.015, 0] })], material: new MeshStandardMaterial({ color: '#b9a184', normalMap: card.normalMap, roughness: 0.95, vertexColors: true }) },
        { tint: true, pieces: [block(0.012, 0.5, 3.86, { at: [1.117, 0.33, 0] }), ...[-1, 1].map((k) => block(0.96, 0.46, 0.012, { at: [0.54, 0.34, k * 1.937] }))], material: new MeshStandardMaterial({ roughness: 0.8, normalMap: card.normalMap, vertexColors: true }) },
        { pieces: [-1, 1].map((k) => block(0.96, 0.1, 0.014, { at: [0.54, 0.09, k * 1.937] })), material: plain('#3a2620', 1) },
      ], 2),
      match: new Prop(s, [{ pieces: [block(0.07, 0.07, 1.25)], material: plain('#d9bb86', 0.85) }, { pieces: [stone(0.075, 0.12, 2, 3, { at: [0, 0, 0.64], scale: [0.9, 0.9, 1.4] })], material: plain('#7c1f18', 0.95) }], 8),
      drink: new Prop(s, [{ tint: true, shadow: true, pieces: [turned([[0, 0.2], [0.8, 0.2], [0.85, 0.5], [0.88, 1.5], [0, 1.5]], {}, 40)], material: new MeshPhysicalMaterial({ transparent: true, opacity: 0.86, roughness: 0.08, clearcoat: 1, vertexColors: true }) }], 6),
      glass: new Prop(s, [{ shadow: false, pieces: [turned([[0, 0.02], [0.84, 0.02], [0.92, 0.08], [0.95, 0.6], [1, 2.15], [0.96, 2.18], [0.93, 2.15], [0.88, 0.6], [0.82, 0.18], [0, 0.18]], {}, 48)], material: glass('#e8f0ee', 0.24) }], 6),
      cork: new Prop(s, [{ pieces: [turned([[0, 0], [0.9, 0], [0.97, 0.06], [0.99, 0.7], [0.94, 1.32], [0.9, 1.38], [0, 1.38]], {}, 36)], material: new MeshStandardMaterial({ map: cork.map, normalMap: cork.normalMap, roughness: 0.95, vertexColors: true }) }], 6),
      spill: new Prop(s, [{ shadow: false, pieces: [puddle()], material: new MeshPhysicalMaterial({ color: '#2c1608', transparent: true, opacity: 0.5, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 1.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, vertexColors: true }) }], 6),
      napkin: new Prop(s, [
        { pieces: [slab(1.72, 0.03, 1.72, 0.01, { turn: [0, 0.5, 0] }), slab(1.7, 0.03, 1.7, 0.01, { at: [0.02, 0.022, -0.02], turn: [0, 0.53, 0] })], material: new MeshStandardMaterial({ color: '#b5afa2', normalMap: card.normalMap, roughness: 1, vertexColors: true }) },
        { pieces: [-1, 1].flatMap((k) => [piece(block(1.5, 0.004, 0.03, { at: [0, 0.04, k * 0.74] }), { turn: [0, 0.53, 0] }), piece(block(0.03, 0.004, 1.5, { at: [k * 0.74, 0.04, 0] }), { turn: [0, 0.53, 0] })]), shadow: false, material: plain('#a3372c', 0.9) },
      ], 6),
      olive: new Prop(s, [{ pieces: [orb(0.23, { scale: [1, 0.96, 1.3] })], material: new MeshPhysicalMaterial({ color: '#69742c', roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2, vertexColors: true }) }, { pieces: [orb(0.09, { at: [0, 0, 0.255], scale: [1, 1, 0.6] })], material: plain('#9c2f1c', 0.4) }], 26),
      bottle: new Prop(s, [
        { pieces: [turned([[0, 0], [0.55, 0], [0.62, 0.08], [0.62, 1.9], [0.56, 2.3], [0.3, 2.95], [0.225, 3.4], [0.22, 3.95], [0.26, 3.98], [0.26, 4.1], [0, 4.1]], {}, 40)], material: new MeshPhysicalMaterial({ color: '#2a1608', roughness: 0.06, clearcoat: 1, envMapIntensity: 1.5, vertexColors: true }) },
        { tint: true, pieces: [turned([[0.63, 0.55], [0.63, 1.6]], {}, 40), turned([[0.262, 3.35], [0.236, 3.6]], {}, 24)], material: plain('#ffffff', 0.7) },
        { pieces: [turned([[0.633, 0.95], [0.633, 1.2]], {}, 40)], material: plain('#e8dcc0', 0.7) },
      ], 6),
      bowl: new Prop(s, [{ pieces: [turned([[0, 0.05], [0.62, 0], [0.7, 0.06], [1.12, 0.52], [1.2, 0.68], [1.14, 0.69], [1.02, 0.52], [0.6, 0.16], [0, 0.12]], {}, 48)], material: new MeshPhysicalMaterial({ color: '#dcd6c8', roughness: 0.3, clearcoat: 0.8, vertexColors: true }) }], 3),
      hoop: new Prop(s, [{ ...shine(0.8), pieces: [flat(new RingGeometry(0.94, 0.99, 64), false)] }], 14),
      dash: new Prop(s, [{ ...shine(0.85), pieces: [flat(new CircleGeometry(0.055, 14), false)] }], 90),
      tip: new Prop(s, [{ ...shine(0.95), pieces: [flat(new ShapeGeometry(new Shape().moveTo(0, -0.34).lineTo(0.17, 0).lineTo(0, -0.07).lineTo(-0.17, 0)), false)] }], 2),
    };
  }

  /** Luces del local, desenfocadas al fondo. */
  private lamps() {
    const group = new Group();
    for (let i = 0; i < 16; i++) {
      const warm = noise(i, 2.5);
      const disc = new Mesh(new CircleGeometry(0.7 + noise(i, 7.5) * 1.3, 32), new MeshBasicMaterial({ color: ['#ffb060', '#ff8a3c', '#ffd8a0', '#9ab8c8'][i % 4]!, transparent: true, opacity: 0.1 + warm * 0.22, depthWrite: false, fog: false }));
      disc.position.set((i - 7.5) * 3.8 + noise(i, 4.5) * 3, 1 + noise(i, 1.5) * 9, -34 - warm * 8);
      group.add(disc);
    }
    this.scene.add(group);
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
function skinMaps() {
  const { map, normalMap } = skin();
  return { map, normalMap };
}
