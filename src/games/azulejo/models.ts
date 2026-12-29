import { Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry } from 'three';
import { clamp } from '@/game-kit/math';
import { bright } from '@/game-kit/three';
import type { Mood } from '@/game-kit/three';
import { blendTone, block, dome, fbm, join, noise, orb, piece, print, Prop, rod, slab, studio, StudioWorld, surface, tone } from '@/game-kit/studio';
import type { Look, Piece } from '@/game-kit/studio';
import { PALETTES } from './bag';

export const MOODS: readonly Mood[] = [
  { sky: '#b9c6cc', above: '#dfe9f2', below: '#b8a88c', sun: '#fff0d6', ambient: 1.15, power: 3.1 },
  { sky: '#c9a684', above: '#f2dcc4', below: '#a8805c', sun: '#ffcf98', ambient: 1, power: 3.2 },
  { sky: '#6f7a90', above: '#c6d2ea', below: '#6e6a70', sun: '#f4dcc8', ambient: 1.15, power: 2.3 },
];
const LOOKS: readonly Look[] = [
  { exposure: 0.92, bloom: 0.08, threshold: 1.1, vignette: 0.32, grain: 0.03, contrast: 1.07, saturation: 0.95 },
  { exposure: 0.92, bloom: 0.1, threshold: 1.1, vignette: 0.36, grain: 0.03, contrast: 1.07, saturation: 0.93 },
  { exposure: 0.95, bloom: 0.08, threshold: 1.1, vignette: 0.42, grain: 0.035, contrast: 1.06, saturation: 0.9 },
];
export const HOUSES = [
  { name: 'La casa de los limones', wall: '#c9b083', trim: '#3f5a4c' },
  { name: 'La pastelería', wall: '#b89a8e', trim: '#5c3a30' },
  { name: 'La escuela de fado', wall: '#98a499', trim: '#2e4438' },
  { name: 'La estación', wall: '#d2c8b4', trim: '#2f4a66' },
  { name: 'El balcón de Amalia', wall: '#ae7d66', trim: '#4a3226' },
  { name: 'El palacete', wall: '#8f9aa6', trim: '#3a3f4c' },
] as const;

type Palette = readonly [string, string, string, string];
const TAU = Math.PI * 2;

/** Cal vieja: brochazos, humedad y desconchados que dejan ver el mortero. */
const lime = () => {
  const made = surface('azulejo-cal', {
    size: 1024, depth: 3.2,
    height: (u, v) => {
      const chip = fbm(u * 5, v * 5, 5, { period: 5, z: 3 });
      return (chip > 0.7 ? 0.25 : 0.6) + fbm(u * 60, v * 60, 3, { period: 60 }) * 0.16 + fbm(u * 9, v * 26, 3, { z: 5 }) * 0.06 * Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 12);
    },
    color: (u, v, h) => {
      const stain = 0.8 + fbm(u * 3, v * 3, 5, { period: 3, z: 9 }) * 0.36;
      const c = h < 0.46 ? tone('#d6cdc0') : tone('#ffffff');
      return [c[0] * stain, c[1] * stain, c[2] * stain];
    },
  });
  for (const map of [made.map, made.normalMap]) map?.repeat.set(1 / 13, 1 / 13);
  return made;
};
const edge = (u: number, v: number) => Math.min((u * 4) % 1, 1 - ((u * 4) % 1), (v * 4) % 1, 1 - ((v * 4) % 1));
/** Mortero peinado con llana dentada; cada casilla mide uno. */
const mortar = () => {
  const made = surface('azulejo-mortero', {
  size: 1024, depth: 7,
  height: (u, v) => {
    const [x, y] = [(u * 4) % 1, (v * 4) % 1];
    const cell = Math.floor(u * 4) + Math.floor(v * 4);
    const comb = Math.abs(Math.sin(((cell % 2 ? x : y) + (noise(u * 8, v * 8, 1, 8) - 0.5) * 0.12) * Math.PI * 7));
    return edge(u, v) < 0.022 ? 0.1 : 0.35 + comb * 0.4 + fbm(u * 60, v * 60, 3, { period: 60 }) * 0.22;
  },
  color: (u, v, h) => {
    const dirt = 0.86 + fbm(u * 6, v * 6, 4, { period: 6, z: 4 }) * 0.26;
    const c = blendTone(tone('#77706a'), tone('#c2b9ab'), clamp(h * 1.25, 0, 1));
    return edge(u, v) < 0.03 ? [0.24, 0.22, 0.2] : [c[0] * dirt, c[1] * dirt, c[2] * dirt];
  },
});
  for (const map of [made.map, made.normalMap]) map?.repeat.set(0.25, 0.25);
  return made;
};
const granite = () => surface('azulejo-granito', {
  size: 512, depth: 3, height: (u, v) => fbm(u * 40, v * 40, 3, { period: 40 }),
  color: (u, v) => {
    const n = noise(u * 120, v * 120, 2, 120);
    const c = blendTone(tone('#8c8780'), tone('#d4cec4'), clamp(0.2 + n * 0.7 + (fbm(u * 5, v * 5, 3, { period: 5 }) - 0.5) * 0.7, 0, 1));
    return n > 0.86 ? [0.24, 0.23, 0.23] : c;
  },
});
const timber = () => {
  const made = surface('azulejo-tabla', {
    size: 512, depth: 4,
    height: (u, v) => fbm(u * 3, v * 60, 3, { period: 0, z: 2 }) * 0.6 + noise(u * 5, v * 17, 7) * 0.4,
    color: (u, v, h) => {
      const c = blendTone(tone('#6f5439'), tone('#cdae84'), clamp((h - 0.25) * 1.9, 0, 1));
      const lime = noise(u * 18, v * 18, 4) > 0.86 ? 0.35 : 0;
      return blendTone(c, [0.86, 0.83, 0.77], lime);
    },
  });
  for (const map of [made.map, made.normalMap]) map?.repeat.set(0.3, 0.3);
  return made;
};
const clay = () => surface('azulejo-barro', { size: 256, depth: 6, height: (u, v) => fbm(u * 18, v * 18, 4, { period: 18 }), color: (_, __, h) => blendTone(tone('#8a4a30'), tone('#c98d6a'), clamp((h - 0.25) * 1.9, 0, 1)) });
/** El vidriado nunca queda plano del todo. */
const glaze = () => surface('azulejo-vidriado', { size: 256, depth: 2.4, height: (u, v) => fbm(u * 3, v * 3, 3, { period: 3 }) + noise(u * 50, v * 50, 1, 50) * 0.02 });

type Pen = CanvasRenderingContext2D;
const SIZE = 384;
/** Cerámica pintada a mano: aguadas, borde más oscuro y motas del horno. */
function painted(name: string, ground: string, draw: (ctx: Pen) => void) {
  return print(`azulejo-${name}`, SIZE, SIZE, (ctx) => {
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.save();
    ctx.translate(SIZE / 2, SIZE / 2);
    ctx.scale(SIZE / 200, SIZE / 200);
    draw(ctx);
    ctx.restore();
    for (let i = 0; i < 260; i++) {
      const [x, y, k] = [noise(i, 1.5) * SIZE, noise(i, 7.5) * SIZE, noise(i, 3.5)];
      ctx.fillStyle = i % 7 ? `rgb(255 252 240 / ${0.03 + k * 0.05})` : `rgb(40 30 25 / ${0.1 + k * 0.2})`;
      ctx.beginPath();
      ctx.ellipse(x, y, i % 7 ? 4 + k * 20 : 0.7 + k, i % 7 ? 3 + k * 9 : 0.7 + k, k * 6, 0, TAU);
      ctx.fill();
    }
    const edge = ctx.createRadialGradient(SIZE / 2, SIZE / 2, SIZE * 0.42, SIZE / 2, SIZE / 2, SIZE * 0.72);
    edge.addColorStop(0, 'rgb(60 45 30 / 0)');
    edge.addColorStop(1, 'rgb(60 45 30 / .3)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, SIZE, SIZE);
  });
}
const quarters = (ctx: Pen, draw: () => void) => {
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    draw();
    ctx.restore();
  }
};
const disc = (ctx: Pen, x: number, y: number, r: number, fill: string) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
};
const line = (ctx: Pen, color: string, width: number, way: (ctx: Pen) => void) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  way(ctx);
  ctx.stroke();
};
const fill = (ctx: Pen, color: string, way: (ctx: Pen) => void) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  way(ctx);
  ctx.fill();
};
/** Hoja con nervio, de una pincelada. */
const leaf = (ctx: Pen, from: number, to: number, wide: number, color: string, vein: string) => {
  fill(ctx, color, (c) => { c.moveTo(0, -from); c.bezierCurveTo(wide, -from - (to - from) * 0.3, wide * 0.8, -from - (to - from) * 0.75, 0, -to); c.bezierCurveTo(-wide * 0.8, -from - (to - from) * 0.75, -wide, -from - (to - from) * 0.3, 0, -from); });
  line(ctx, vein, 2, (c) => { c.moveTo(0, -from - 5); c.lineTo(0, -to + 9); });
};

/** Los cuatro dibujos del taller. Juntos forman paño, como en las fachadas de verdad. */
const PATTERNS: readonly ((ctx: Pen, p: Palette) => void)[] = [
  (ctx, [base, main, light, accent]) => {
    quarters(ctx, () => {
      disc(ctx, 100, 100, 62, main);
      disc(ctx, 100, 100, 50, base);
      disc(ctx, 100, 100, 40, light);
      disc(ctx, 100, 100, 22, main);
      leaf(ctx, 12, 88, 24, main, base);
    });
    quarters(ctx, () => { ctx.rotate(Math.PI / 4); leaf(ctx, 10, 56, 14, light, main); });
    disc(ctx, 0, 0, 15, accent);
    disc(ctx, 0, 0, 6, main);
  },
  (ctx, [base, main, light, accent]) => {
    quarters(ctx, () => {
      ctx.save();
      ctx.rotate(Math.PI / 4);
      leaf(ctx, 18, 128, 38, main, base);
      ctx.restore();
      line(ctx, light, 9, (c) => c.arc(0, -100, 34, 0, Math.PI));
      disc(ctx, 0, -100, 17, accent);
      line(ctx, main, 3, (c) => c.arc(0, -100, 45, 0.25, Math.PI - 0.25));
    });
    disc(ctx, 0, 0, 17, light);
    disc(ctx, 0, 0, 8, main);
  },
  (ctx, [base, main, light, accent]) => {
    ctx.fillStyle = main;
    ctx.fillRect(-100, -100, 200, 200);
    quarters(ctx, () => {
      line(ctx, base, 8, (c) => c.arc(100, 100, 74, Math.PI, Math.PI * 1.5));
      line(ctx, light, 4, (c) => c.arc(100, 100, 58, Math.PI, Math.PI * 1.5));
      disc(ctx, 100, 100, 30, base);
      disc(ctx, 100, 100, 14, accent);
      leaf(ctx, 26, 66, 15, base, main);
    });
    disc(ctx, 0, 0, 22, base);
    disc(ctx, 0, 0, 11, accent);
  },
  (ctx, [base, main, light, accent]) => {
    quarters(ctx, () => {
      fill(ctx, accent, (c) => { c.moveTo(-100, -100); c.lineTo(100, -100); c.lineTo(0, 0); });
      fill(ctx, base, (c) => { c.moveTo(-68, -100); c.lineTo(68, -100); c.lineTo(0, -32); });
      fill(ctx, main, (c) => { c.moveTo(-42, -100); c.lineTo(42, -100); c.lineTo(0, -58); });
      line(ctx, base, 4, (c) => { c.moveTo(-100, -100); c.lineTo(0, 0); });
    });
    quarters(ctx, () => { ctx.rotate(Math.PI / 4); leaf(ctx, 4, 46, 13, light, main); });
    disc(ctx, 0, 0, 8, main);
  },
];
const frame = (ctx: Pen, main: string) => {
  line(ctx, main, 5, (c) => c.rect(-90, -90, 180, 180));
  quarters(ctx, () => { fill(ctx, main, (c) => { c.moveTo(86, 86); c.lineTo(86, 56); c.quadraticCurveTo(80, 80, 56, 86); }); });
  ctx.scale(1.16, 1.16);
};
/** Figuras de encargo, a trazo, como las sueltas antiguas. */
const FIGURES: Record<'sol' | 'pez' | 'gallo', (ctx: Pen, p: Palette) => void> = {
  sol: (ctx, [base, main]) => {
    frame(ctx, main);
    for (let i = 0; i < 16; i++) {
      ctx.save();
      ctx.rotate((i * TAU) / 16);
      fill(ctx, i % 2 ? main : '#c98a2c', (c) => { c.moveTo(-9, -34); c.quadraticCurveTo(i % 2 ? 0 : 7, -52, 0, i % 2 ? -62 : -72); c.quadraticCurveTo(i % 2 ? 0 : -3, -50, 9, -34); });
      ctx.restore();
    }
    disc(ctx, 0, 0, 34, main);
    disc(ctx, 0, 0, 30, '#d9a23a');
    line(ctx, base, 3, (c) => c.arc(0, 0, 21, 0, TAU));
    line(ctx, main, 2.5, (c) => c.arc(0, 0, 12, 0, TAU));
  },
  pez: (ctx, [base, main, light]) => {
    frame(ctx, main);
    fill(ctx, main, (c) => { c.moveTo(-64, 2); c.bezierCurveTo(-36, -44, 14, -40, 36, -6); c.lineTo(66, -32); c.quadraticCurveTo(54, 2, 66, 34); c.lineTo(36, 10); c.bezierCurveTo(12, 42, -38, 42, -64, 2); });
    fill(ctx, light, (c) => { c.moveTo(-30, -20); c.bezierCurveTo(-6, -30, 14, -22, 28, -2); c.bezierCurveTo(12, 24, -8, 28, -30, 22); c.quadraticCurveTo(-20, 0, -30, -20); });
    for (let i = 0; i < 4; i++) for (let k = -1; k <= 1; k++) line(ctx, main, 2.6, (c) => c.arc(-18 + i * 11, k * 11 + (i % 2) * 5, 7, -1.2, 1.2));
    disc(ctx, -45, -6, 6, base);
    disc(ctx, -45, -6, 2.8, main);
    fill(ctx, main, (c) => { c.moveTo(-14, -28); c.quadraticCurveTo(4, -54, 22, -44); c.quadraticCurveTo(14, -34, 16, -20); });
    line(ctx, light, 3, (c) => { for (const x of [-46, -10, 26]) { c.moveTo(x, 56); c.quadraticCurveTo(x + 9, 48, x + 18, 56); } });
  },
  gallo: (ctx, [base, main, light]) => {
    frame(ctx, main);
    for (let i = 0; i < 4; i++) line(ctx, i % 2 ? main : '#a8442f', 8, (c) => { c.moveTo(-12, 16); c.bezierCurveTo(-40 - i * 4, 14 - i * 6, -52 + i * 3, -18 - i * 11, -30 + i * 9, -34 - i * 7); });
    fill(ctx, main, (c) => { c.moveTo(-26, 12); c.bezierCurveTo(-6, 4, 4, -14, 8, -40); c.bezierCurveTo(14, -58, 36, -52, 36, -34); c.bezierCurveTo(48, -2, 40, 38, 6, 40); c.bezierCurveTo(-14, 42, -26, 30, -26, 12); });
    fill(ctx, light, (c) => { c.moveTo(-12, 14); c.quadraticCurveTo(10, 4, 24, 8); c.quadraticCurveTo(18, 30, -4, 30); c.quadraticCurveTo(-12, 26, -12, 14); });
    fill(ctx, '#a8442f', (c) => { c.moveTo(8, -48); c.quadraticCurveTo(6, -66, 16, -58); c.quadraticCurveTo(18, -74, 26, -60); c.quadraticCurveTo(36, -70, 36, -50); });
    fill(ctx, '#a8442f', (c) => c.ellipse(36, -22, 5, 10, 0, 0, TAU));
    fill(ctx, '#c98a2c', (c) => { c.moveTo(35, -42); c.lineTo(54, -34); c.lineTo(36, -29); });
    disc(ctx, 27, -40, 3.6, base);
    line(ctx, '#c98a2c', 4.5, (c) => { for (const x of [0, 16]) { c.moveTo(x, 40); c.lineTo(x, 62); c.moveTo(x - 7, 63); c.lineTo(x + 10, 63); } });
  },
};
/** Rótulos de las herramientas: la misma cerámica, pintada en un solo color. */
const SIGNS: Record<'hammer' | 'turn' | 'swap', (ctx: Pen, ink: string) => void> = {
  hammer: (ctx, ink) => {
    ctx.rotate(0.6);
    line(ctx, ink, 12, (c) => { c.moveTo(0, -20); c.lineTo(0, 58); });
    fill(ctx, ink, (c) => { c.moveTo(-34, -46); c.lineTo(22, -46); c.quadraticCurveTo(40, -44, 48, -24); c.quadraticCurveTo(34, -30, 22, -20); c.lineTo(-34, -20); });
  },
  turn: (ctx, ink) => {
    line(ctx, ink, 12, (c) => c.arc(0, 0, 40, -0.9, 3.9));
    ctx.rotate(-0.9);
    fill(ctx, ink, (c) => { c.moveTo(18, 6); c.lineTo(64, 6); c.lineTo(41, -28); });
  },
  swap: (ctx, ink) => {
    for (const k of [1, -1]) {
      line(ctx, ink, 12, (c) => { c.moveTo(-44 * k, -20 * k); c.lineTo(24 * k, -20 * k); });
      fill(ctx, ink, (c) => { c.moveTo(22 * k, -42 * k); c.lineTo(54 * k, -20 * k); c.lineTo(22 * k, 2 * k); });
    }
  },
};

/** Cara de azulejo, con la textura derecha. */
const face = (size: number, z: number) => piece(new PlaneGeometry(size, size), { at: [0, 0, z] }, true);

export class Street extends StudioWorld {
  readonly bits;
  readonly tiles: Prop[];
  readonly figures: Record<'sol' | 'pez' | 'gallo', Prop>;
  readonly signs: Record<'hammer' | 'turn' | 'swap', Prop>;
  private readonly branch = new Group();
  private readonly plaster = new MeshStandardMaterial({ roughness: 0.95, vertexColors: true });
  private readonly paint = new MeshStandardMaterial({ roughness: 0.62, vertexColors: true });
  constructor(skin: string) {
    super({ mood: MOODS[0]!, near: 80, far: 190, sun: [-9, 11, 13], shadow: 16, detail: 2048 });
    this.look = LOOKS[0]!;
    this.surroundings = studio(dome('#8fb0cc', '#d8d4c8', '#8a7a66', 0.75), [[[-46, 60, 44], 34, 34, '#fff2da', 5], [[60, 10, 70], 26, 60, '#dfe8ef', 1.1], [[-10, 34, 90], 70, 10, '#ffffff', 1.3]]);
    const s = this.scene;
    const palette = PALETTES[skin] ?? PALETTES.lisboa!;
    const [cal, bed, rock, wood, earth, wave] = [lime(), mortar(), granite(), timber(), clay(), glaze()];
    Object.assign(this.plaster, { map: cal.map, normalMap: cal.normalMap });
    const std = (color: string, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });
    const stoneware = new MeshStandardMaterial({ map: rock.map, normalMap: rock.normalMap, roughness: 0.82, vertexColors: true });
    const plank = new MeshStandardMaterial({ map: wood.map, normalMap: wood.normalMap, roughness: 0.88, vertexColors: true });
    const biscuit = new MeshStandardMaterial({ map: earth.map, normalMap: earth.normalMap, roughness: 1, vertexColors: true });
    const enamel = (name: string, ground: string, draw: (ctx: Pen) => void) => new MeshPhysicalMaterial({ map: painted(name, ground, draw), normalMap: wave.normalMap, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.07, clearcoatNormalMap: wave.normalMap, envMapIntensity: 0.7, vertexColors: true });
    const rim = () => new MeshPhysicalMaterial({ color: palette[0], roughness: 0.35, clearcoat: 0.8, vertexColors: true });
    // La pieza: barro por detrás, esmalte en el canto y dibujo en la cara.
    const tile = (material: MeshPhysicalMaterial, max: number) => new Prop(s, [
      { pieces: [slab(0.965, 0.965, 0.13, 0.012, { at: [0, 0, 0.015] })], material: biscuit },
      { pieces: [slab(0.968, 0.968, 0.09, 0.035, { at: [0, 0, 0.1] })], material: rim() },
      { pieces: [face(0.915, 0.153)], material, tint: true },
    ], max);
    this.tiles = [
      ...PATTERNS.map((draw, i) => tile(enamel(`${skin}-${i}`, palette[0], (ctx) => draw(ctx, palette)), 130)),
      new Prop(s, [{ pieces: [slab(0.95, 0.44, 0.2, 0.03, { at: [0, 0.245, 0.02] }), slab(0.45, 0.44, 0.2, 0.03, { at: [-0.25, -0.245, 0.03] }), slab(0.45, 0.44, 0.2, 0.03, { at: [0.25, -0.245, 0.01] })], material: biscuit }], 70),
    ];
    const cream: Palette = skin === 'noche' ? ['#e6dcc0', '#26304e', '#6b7aa6', palette[3]] : palette;
    const figure = (id: 'sol' | 'pez' | 'gallo') => tile(enamel(`${skin}-${id}`, cream[0], (ctx) => FIGURES[id](ctx, cream)), 90);
    this.figures = { sol: figure('sol'), pez: figure('pez'), gallo: figure('gallo') };
    const sign = (id: 'hammer' | 'turn' | 'swap') => new Prop(s, [
      { pieces: [slab(1.72, 1.72, 0.12, 0.03)], material: std('#24262a', 0.5, 0.7) },
      { pieces: [face(1.52, 0.064)], tint: true, material: enamel(`${skin}-${id}`, '#ece6d6', (ctx) => { line(ctx, '#22334f', 4, (c) => c.rect(-88, -88, 176, 176)); SIGNS[id](ctx, '#22334f'); }) },
    ]);
    this.signs = { hammer: sign('hammer'), turn: sign('turn'), swap: sign('swap') };

    const steel = std('#9a9da0', 0.42, 0.85);
    const [half, wide] = [4.32, 0.55];
    const ring = (inner: number, width: number, depth: number, z: number): Piece[] => [-1, 1].flatMap((k) => [slab((inner + width) * 2, width, depth, 0.05, { at: [0, k * (inner + width / 2), z] }), slab(width, inner * 2, depth, 0.05, { at: [k * (inner + width / 2), 0, z] })]);
    this.bits = {
      wall: new Prop(s, [{ pieces: [piece(new PlaneGeometry(90, 60))], tint: true, material: this.plaster }]),
      bed: new Prop(s, [
        { pieces: [piece(new PlaneGeometry(half * 2, half * 2), { at: [0, 0, -0.1] })], material: std('#6e675f', 1) },
        { pieces: [piece(new PlaneGeometry(8, 8), { at: [0, 0, -0.06] })], material: new MeshStandardMaterial({ map: bed.map, normalMap: bed.normalMap, roughness: 1, vertexColors: true }) },
        { pieces: ring(half - 0.24, wide, 0.5, 0), material: stoneware },
      ]),
      plaque: new Prop(s, [{ pieces: [slab(1, 1.42, 0.26, 0.05)], material: stoneware }]),
      plank: new Prop(s, [{ pieces: [-0.42, 0, 0.42].map((z, i) => slab(1, 0.13, 0.38, 0.02, { at: [i * 0.004, 0, z] })), material: plank }], 6),
      pole: new Prop(s, [{ pieces: [rod(0.085, 0.085, 1)], material: steel }], 12),
      joint: new Prop(s, [{ pieces: [rod(0.14, 0.14, 0.26), slab(0.3, 0.2, 0.2, 0.04, { at: [0, 0, 0.1] }), rod(0.035, 0.035, 0.2, { at: [0.1, 0, 0.2], turn: [Math.PI / 2, 0, 0] }, 6)], material: std('#6a5a48', 0.6, 0.7) }], 12),
      window: new Prop(s, [
        { pieces: [...[-1, 1].map((k) => slab(0.42, 5.4, 0.42, 0.05, { at: [k * 1.7, 0, 0] })), slab(3.82, 0.48, 0.46, 0.05, { at: [0, 2.75, 0] }), slab(4.2, 0.34, 0.8, 0.05, { at: [0, -2.8, 0.1] })], material: stoneware },
        { pieces: [slab(3, 5, 0.1, 0.02, { at: [0, 0, -0.12] })], material: new MeshPhysicalMaterial({ color: '#1b2126', roughness: 0.06, clearcoat: 1, envMapIntensity: 1.2, vertexColors: true }) },
        { tint: true, pieces: [...[-1, 0, 1].map((k) => slab(k ? 0.2 : 0.26, 5, 0.16, 0.02, { at: [k * 1.4, 0, 0] })), ...[-2.4, -0.8, 0.8, 2.4].map((y) => slab(2.9, y * y > 4 ? 0.2 : 0.09, 0.14, 0.02, { at: [0, y, 0] }))], material: this.paint },
      ], 6),
      pipe: new Prop(s, [{ pieces: [rod(0.17, 0.17, 40), ...[-14, -7, 0, 7, 14].map((y) => rod(0.215, 0.215, 0.24, { at: [0, y, 0] }))], material: std('#7d8479', 0.55, 0.5) }], 2),
      hint: new Prop(s, [{ shadow: false, tint: true, pieces: [face(0.94, 0)], material: bright(0.5) }], 70),
      flash: new Prop(s, [{ shadow: false, tint: true, pieces: [face(0.96, 0)], material: bright(0.55) }], 80),
    };
    // Una rama fuera de cuadro: solo se ve su sombra en la pared.
    const leaves = join(Array.from({ length: 90 }, (_, i) => {
      const [a, b] = [noise(i, 2.5) * 9 - 4.5, noise(i, 9.5) * 5 - 2.5];
      return orb(0.42, { at: [a, b + a * 0.25, noise(i, 5.5) * 2], scale: [1, 0.42, 0.1], turn: [0, 0, noise(i, 4.5) * 6] }, 8);
    }));
    const shade = new Mesh(join([leaves, block(10, 0.12, 0.12, { turn: [0, 0, 0.24] })]), new MeshStandardMaterial({ colorWrite: false, depthWrite: false }));
    shade.castShadow = true;
    this.branch.add(shade);
    this.branch.position.set(-11.6, 13, 9);
    s.add(this.branch);
  }
  /** Cambia la hora del día con cada encargo y mueve un poco la rama. */
  hour(order: number, time: number) {
    const i = (order - 1) % MOODS.length;
    this.blend(MOODS[i]!, MOODS[i]!, 0);
    this.look = LOOKS[i]!;
    this.branch.rotation.z = Math.sin(time * 0.7) * 0.025 + Math.sin(time * 1.9) * 0.008;
  }
  private get all() { return [...this.tiles, ...Object.values(this.figures), ...Object.values(this.signs), ...Object.values(this.bits)]; }
  begin() { for (const b of this.all) b.begin(); }
  flush() { for (const b of this.all) b.flush(); }
}
