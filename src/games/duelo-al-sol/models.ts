import { BufferAttribute, Color, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, PointLight } from 'three';
import { clamp, lerp } from '@/game-kit/math';
import { bright } from '@/game-kit/three';
import type { Mood } from '@/game-kit/three';
import { blendTone, block, cable, cut, dome, fbm, Heaven, noise, orb, piece, print, Prop, ring, rod, slab, stone, studio, StudioWorld, surface, tone, turned } from '@/game-kit/studio';
import type { Look, Piece, Surface, Tone } from '@/game-kit/studio';
import { boulders, butte, foliage, rockSkin, saguaro, tuft } from '@/game-kit/studio/nature';

const times = (c: Tone, k: number): Tone => [c[0] * k, c[1] * k, c[2] * k];
export const PLACES = ['Pueblo Merengue', 'Cañón Canela', 'Mina de Azúcar', 'Pueblo Fantasma'] as const;
/** Mediodía de polvo, atardecer en el cañón, mañana fría en la mina y noche con farolillos. */
export const MOODS: readonly Mood[] = [
  { sky: '#c8b090', above: '#c8d4dc', below: '#a07c54', sun: '#ffe0b0', ambient: 0.9, power: 3.5 },
  { sky: '#c08860', above: '#b8a4a4', below: '#94543c', sun: '#ffb070', ambient: 0.85, power: 3.4 },
  { sky: '#b4c0c4', above: '#d0dce4', below: '#8c8474', sun: '#fff0d8', ambient: 0.95, power: 2.9 },
  { sky: '#1c2838', above: '#7c94b8', below: '#4c4038', sun: '#a8bce0', ambient: 0.8, power: 1.5 },
];
const look = (exposure: number, extra: Partial<Look> = {}): Look => ({ exposure, bloom: 0.12, threshold: 1.1, vignette: 0.42, grain: 0.035, contrast: 1.08, saturation: 0.96, ...extra });
export const LOOKS: readonly Look[] = [look(1.02), look(1, { shades: '#fff0ec', lights: '#fff8f0' }), look(0.9), look(1.2, { bloom: 0.3, threshold: 0.9 })];
const SKIES = [['#4c7ca4', '#c0b498', 0], ['#54607c', '#d8945c', 0], ['#5c8cb0', '#c0ccd0', 0], ['#050a14', '#1c2a40', -0.7]] as const;
export const LAND = [
  { sand: '#c89c68', road: '#d0a878', rock: '#c08c6c', walls: ['#a0644c', '#b89c70', '#6c8078', '#a88458'], leaf: '#8c8c54', lamp: 0 },
  { sand: '#b46c44', road: '#bc7c54', rock: '#b4947c', walls: ['#8c5438', '#b08c60', '#7c4438', '#947060'], leaf: '#847848', lamp: 0.35 },
  { sand: '#b4a484', road: '#bcae90', rock: '#a89c88', walls: ['#7c8468', '#a07c58', '#687c8c', '#a8986c'], leaf: '#8c945c', lamp: 0 },
  { sand: '#64605c', road: '#6c6864', rock: '#545460', walls: ['#686c74', '#74686c', '#5c6c70', '#786c64'], leaf: '#5c6454', lamp: 1 },
] as const;

/** Tablas a la intemperie: junta oscura, clavos y pintura que se va. */
const siding = () => surface('oeste-tablas', {
  size: 1024, depth: 5,
  height: (u, v) => { const row = (v * 5) % 1; return clamp(Math.min(row * 9, (1 - row) * 3.4 + 0.35), 0, 0.8) + fbm(u * 5, v * 90, 4, { period: 0 }) * 0.22; },
  color: (u, v, h) => {
    const [row, id] = [(v * 5) % 1, noise(Math.floor(v * 5), 3, 7, 5)];
    const worn = clamp((fbm(u * 5, v * 34, 4, { period: 0 }) - 0.5) * 4 + (fbm(u * 3, v * 3, 3, { period: 3 }) - 0.5) * 3, 0, 1);
    return times(blendTone([1, 1, 1], tone('#a89884'), worn * 0.8), (0.72 + id * 0.24) * (0.5 + Math.min(1, row * 12, h * 1.5) * 0.5));
  },
  rough: (_, __, h) => 0.95 - h * 0.12,
});
const timber = () => surface('oeste-madera', {
  size: 512, depth: 4, height: (u, v) => fbm(u * 4, v * 40, 4, { period: 0 }) * 0.8 + noise(u * 10, v * 160, 2) * 0.2,
  color: (u, v, h) => times(blendTone(tone('#4c3c30'), tone('#c0a88c'), clamp(h * 1.3 - 0.1, 0, 1)), 0.8 + (fbm(u * 3, v * 3, 3, { period: 3 }) - 0.5) * 0.4),
});
/** Tierra pisada: polvo, guijarros y algún terrón. */
const dirt = () => surface('oeste-tierra', {
  size: 1024, depth: 3.4,
  height: (u, v) => fbm(u * 12, v * 12, 6, { period: 12 }) * 0.7 + Math.max(0, noise(u * 90, v * 90, 5, 90) - 0.72) * 1.2,
  color: (u, v, h) => times([1, 1, 1], 0.62 + h * 0.5 + (fbm(u * 4, v * 4, 4, { period: 4 }) - 0.5) * 0.4),
});
const textured = ({ map, normalMap, roughnessMap }: Surface, extra: object = {}) => new MeshStandardMaterial({ map, normalMap, roughnessMap, roughness: 1, vertexColors: true, ...extra });
const std = (color: string, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });

/** Suelo con la calle más clara y las rodadas hundidas. */
function ground(wide: number, long: number, nx: number, nz: number, street: boolean): Piece {
  const plane = new PlaneGeometry(wide, long, nx, nz).rotateX(-Math.PI / 2);
  const spots = plane.getAttribute('position');
  const shade = new Float32Array(spots.count * 3);
  const uv = plane.getAttribute('uv') as BufferAttribute;
  for (let i = 0; i < spots.count; i++) {
    const [x, z] = [spots.getX(i), spots.getZ(i)];
    const rut = street ? Math.max(...[-0.95, 0.95].map((c) => Math.exp(-(((x - c - Math.sin(z * 0.16) * 0.25) / 0.17) ** 2)))) : 0;
    const bump = (fbm(x * 0.35 + 40, z * 0.35 + 90, 4) - 0.5) * (street ? 0.12 : 0.5);
    spots.setY(i, bump - rut * 0.07 - (street ? Math.max(0, Math.abs(x) - wide / 2 + 1.4) * 0.12 : 0));
    const k = 1 - rut * 0.26 + bump * 0.6;
    shade.set([k, k, k], i * 3);
    uv.setXY(i, x * 0.17, z * 0.17);
  }
  plane.computeVertexNormals();
  const made = piece(plane, {}, true);
  // `piece` deja el color en blanco: se repone la sombra de las rodadas.
  const source = plane.index!;
  const colors = made.getAttribute('color') as BufferAttribute;
  for (let i = 0; i < source.count; i++) { const j = source.getX(i) * 3; colors.setXYZ(i, shade[j]!, shade[j + 1]!, shade[j + 2]!); }
  return made;
}

const SIGNS = ['SALOON', 'HOTEL', 'DOCTOR', 'SHERIFF'] as const;
const shopSign = (i: number) => print(`oeste-rotulo-${i}`, 768, 176, (ctx) => {
  ctx.fillStyle = ['#d0c0a0', '#2c3c3c', '#c8bca4', '#5c2c20'][i]!;
  ctx.fillRect(0, 0, 768, 176);
  const ink = ['#5c2418', '#d8c8a0', '#2c3a44', '#d8c090'][i]!;
  ctx.strokeStyle = ctx.fillStyle = ink;
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, 740, 148);
  ctx.font = '400 118px Rye, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(SIGNS[i]!, 384, 94, 680);
  wear(ctx, 768, 176, 420);
}, '400 118px Rye');
/** Desconchones y vetas, para que la pintura no parezca recién dada. */
function wear(ctx: CanvasRenderingContext2D, w: number, h: number, n: number) {
  for (let i = 0; i < n; i++) {
    const [x, y] = [noise(i * 1.7, 3, 5) * w * 1.3 - w * 0.15, noise(i * 2.9, 8, 5) * h * 1.3 - h * 0.15];
    ctx.fillStyle = i % 2 ? 'rgb(70 50 36 / .16)' : 'rgb(236 220 190 / .14)';
    ctx.fillRect(x, y, 8 + (i % 7) * 11, 1 + (i % 3));
  }
}
type Draw = (ctx: CanvasRenderingContext2D) => void;
const shape = (ctx: CanvasRenderingContext2D, color: string, points: readonly (readonly number[])[]) => { ctx.fillStyle = color; ctx.beginPath(); points.forEach((p, i) => { if (p.length === 2) { if (i) ctx.lineTo(p[0]!, p[1]!); else ctx.moveTo(p[0]!, p[1]!); } else ctx.quadraticCurveTo(p[0]!, p[1]!, p[2]!, p[3]!); }); ctx.closePath(); ctx.fill(); };
const disc = (ctx: CanvasRenderingContext2D, color: string, x: number, y: number, rx: number, ry = rx, turn = 0) => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, 7); ctx.fill(); };
const arrow = (color: string): Draw => (ctx) => { ctx.fillStyle = '#e4d8bc'; shape(ctx, color, [[-300, 0], [-60, -190], [-60, -84], [300, -84], [300, 84], [-60, 84], [-60, 190]]); };
/** Dibujos del cartel, pintados a brocha. El centro es (0, 0). */
const ICONS: Record<string, Draw> = {
  pie: (ctx) => {
    disc(ctx, '#ece4d4', 0, -50, 236, 92); disc(ctx, '#ece4d4', -96, -104, 110, 74); disc(ctx, '#ece4d4', 92, -108, 112, 76); disc(ctx, '#f8f2e6', 0, -152, 112, 72);
    ctx.strokeStyle = '#b0a48c'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    for (const [x, y, r] of [[-110, -62, 60], [104, -66, 62], [0, -112, 70]] as const) { ctx.beginPath(); ctx.arc(x, y, r, 0.35, 2.5); ctx.stroke(); }
    disc(ctx, '#a81c1c', 6, -212, 42); disc(ctx, '#e08070', -8, -224, 10);
    shape(ctx, '#a8642c', [[-256, -14], [256, -14], [196, 156], [-196, 156]]);
    ctx.fillStyle = '#7c441c'; for (let i = -4; i <= 4; i++) shape(ctx, '#8c5022', [[i * 48 - 5, 30], [i * 48 + 5, 30], [i * 42 + 4, 156], [i * 42 - 4, 156]]);
    for (let i = -5; i <= 5; i++) disc(ctx, i % 2 ? '#c88444' : '#b87436', i * 49, -6, 34, 27);
  },
  left: arrow('#1c5488'), right: (ctx) => { ctx.scale(-1, 1); arrow('#a82c1c')(ctx); },
  cactus: (ctx) => {
    ctx.strokeStyle = '#3c6438'; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = 104; ctx.beginPath(); ctx.moveTo(0, 200); ctx.lineTo(0, -150); ctx.stroke();
    ctx.lineWidth = 66; for (const [k, y] of [[-1, 60], [1, 0]] as const) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(k * 136, y); ctx.lineTo(k * 136, y - 118); ctx.stroke(); }
    ctx.strokeStyle = '#284828'; ctx.lineWidth = 7; for (const x of [-26, 0, 26]) { ctx.beginPath(); ctx.moveTo(x, 214); ctx.lineTo(x, -160); ctx.stroke(); }
  },
  cow: (ctx) => {
    for (const k of [-1, 1]) { shape(ctx, '#d0c4a4', [[k * 96, -110], [k * 250, -90, k * 244, -224], [k * 312, -40, k * 100, -56]]); disc(ctx, '#5c3420', k * 158, -22, 76, 32, k * 0.35); }
    shape(ctx, '#6c4028', [[-122, -120], [0, -176, 122, -120], [142, 20, 82, 120], [-82, 120], [-142, 20, -122, -120]]);
    shape(ctx, '#e0d4bc', [[-34, -146], [34, -146], [56, 60], [-56, 60]]); disc(ctx, '#c0907c', 0, 136, 108, 66);
    for (const k of [-1, 1]) { disc(ctx, '#201612', k * 76, -44, 17, 21); disc(ctx, '#4c2a20', k * 42, 132, 17, 12); }
  },
  boot: (ctx) => {
    shape(ctx, '#6c3c20', [[-96, -210], [0, -176, 84, -210], [76, 20], [120, 74, 232, 92], [272, 110, 262, 168], [-104, 168], [-116, 60], [-92, 0]]);
    shape(ctx, '#3c2014', [[-108, 164], [268, 164], [268, 188], [10, 188], [-26, 188], [-34, 216], [-104, 216]]);
    ctx.strokeStyle = '#c89c60'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-60, -150); ctx.quadraticCurveTo(-4, -60, 50, -150); ctx.moveTo(-62, -100); ctx.quadraticCurveTo(-4, -4, 52, -100); ctx.stroke();
    ctx.strokeStyle = '#8c8c88'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(-104, 96); ctx.lineTo(-170, 88); ctx.stroke(); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-176 - Math.cos(i * 0.785) * 30, 88 - Math.sin(i * 0.785) * 30); ctx.lineTo(-176 + Math.cos(i * 0.785) * 30, 88 + Math.sin(i * 0.785) * 30); ctx.stroke(); }
  },
  // Por detrás, un reloj a las doce.
  back: (ctx) => {
    ctx.strokeStyle = '#4c3020'; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(0, 0, 178, 0, 7); ctx.stroke();
    for (let i = 0; i < 12; i++) { ctx.save(); ctx.rotate(i * 0.5236); ctx.fillStyle = '#4c3020'; ctx.fillRect(-7, -158, 14, i % 3 ? 22 : 40); ctx.restore(); }
    ctx.fillStyle = '#4c3020'; ctx.fillRect(-9, -126, 18, 136); disc(ctx, '#4c3020', 0, 0, 20); shape(ctx, '#8c2c1c', [[-17, 10], [17, 10], [0, -92]]);
  },
};
const poster = (name: string) => print(`oeste-cartel-${name}`, 896, 576, (ctx) => {
  ctx.fillStyle = name === 'back' ? '#8c6c4c' : '#dccfae';
  ctx.fillRect(0, 0, 896, 576);
  ctx.fillStyle = 'rgb(60 40 26 / .5)';
  for (const y of [143, 287, 431]) ctx.fillRect(0, y, 896, 5);
  ctx.save(); ctx.translate(448, 292); ICONS[name]!(ctx); ctx.restore();
  wear(ctx, 896, 576, 620);
});

/** Cuatro fachadas: falsa fachada escalonada, hotel con balcón, tejado a dos aguas y oficina. Miran a +z. */
function store(kind: number) {
  const hotel = kind === 1;
  const tall = hotel ? 5.6 : 4;
  const walls: Piece[] = [slab(4.7, tall, 3.4, 0.02, { at: [0, tall / 2, 0] })];
  const trim: Piece[] = [-1, 1].map((k) => slab(0.18, tall, 0.12, 0.02, { at: [k * 2.3, tall / 2, 1.72] }));
  const wood: Piece[] = [slab(4.9, 0.12, 1.6, 0.02, { at: [0, 0.26, 2.5] }), ...Array.from({ length: 12 }, (_, i) => slab(0.38, 0.05, 1.6, 0.01, { at: [-2.24 + i * 0.408, 0.34, 2.5], color: i % 3 ? '#ffffff' : '#c8bcac' })), slab(1.5, 0.16, 0.4, 0.02, { at: [0, 0.1, 3.5] })];
  const glass: Piece[] = [];
  const iron: Piece[] = [];
  const front = (w: number, y: number) => { walls.push(slab(w, y, 0.22, 0.02, { at: [0, tall + y / 2, 1.62] })); trim.push(slab(w + 0.24, 0.16, 0.42, 0.03, { at: [0, tall + y, 1.66] }), slab(w + 0.1, 0.08, 0.3, 0.02, { at: [0, tall + y - 0.16, 1.68] })); };
  if (kind === 0) { front(4.8, 1.25); front(2.7, 1.85); }
  if (hotel) front(4.8, 1);
  if (kind === 3) { front(4.8, 1.1); for (let i = 0; i < 9; i++) trim.push(slab(0.12, 0.2, 0.2, 0.02, { at: [-2.1 + i * 0.525, tall + 0.82, 1.78] })); }
  if (kind === 2) {
    walls.push(cut([[-2.35, 0], [2.35, 0], [0, 1.75]], 0.22, 0, { at: [0, tall, 1.6] }));
    for (const k of [-1, 1]) wood.push(slab(3.2, 0.12, 4.1, 0.02, { at: [k * 1.27, tall + 0.92, 0], turn: [0, 0, -k * 0.64] }));
  } else wood.push(slab(4.8, 0.1, 3.4, 0.02, { at: [0, tall + 0.1, -0.1], turn: [0.06, 0, 0] }));
  const window = (x: number, y: number, w = 0.9, h = 1.15) => {
    glass.push(slab(w, h, 0.05, 0.01, { at: [x, y, 1.72] }));
    trim.push(...[-1, 1].flatMap((k) => [slab(0.1, h + 0.2, 0.12, 0.015, { at: [x + k * (w / 2 + 0.05), y, 1.74] }), slab(w + 0.32, 0.1, 0.16, 0.015, { at: [x, y + k * (h / 2 + 0.05), 1.75] })]), slab(0.045, h, 0.08, 0.01, { at: [x, y, 1.74] }), slab(w, 0.045, 0.08, 0.01, { at: [x, y, 1.74] }));
  };
  for (const k of [-1, 1]) window(k * 1.42, 1.7);
  if (hotel) for (const x of [-1.42, 0, 1.42]) window(x, 4.2, 0.8, 1.2);
  // Puerta: batientes en la cantina, de cuarterones en las demás.
  trim.push(...[-1, 1].map((k) => slab(0.12, 2.2, 0.14, 0.02, { at: [k * 0.56, 1.44, 1.74] })), slab(1.36, 0.14, 0.18, 0.02, { at: [0, 2.58, 1.75] }));
  if (kind === 0) {
    glass.push(slab(1, 2.1, 0.04, 0.01, { at: [0, 1.42, 1.7], color: '#383028' }));
    for (const k of [-1, 1]) wood.push(slab(0.48, 1.05, 0.05, 0.01, { at: [k * 0.27, 1.45, 1.8], turn: [0, k * 0.24, 0] }), ...[0, 1, 2, 3, 4].map((i) => slab(0.36, 0.05, 0.09, 0.01, { at: [k * 0.27, 1.12 + i * 0.16, 1.8], turn: [0.4, k * 0.24, 0], color: '#b0a08c' })));
  } else wood.push(slab(1, 2.1, 0.08, 0.02, { at: [0, 1.42, 1.72], color: '#a08c7c' }), ...[-1, 1].flatMap((x) => [0.95, 1.85].map((y) => slab(0.36, 0.66, 0.1, 0.03, { at: [x * 0.23, y, 1.73], color: '#8c7868' }))));
  iron.push(orb(0.045, { at: [0.38, 1.35, 1.84] }, 10));
  // Porche con postes, jabalcones y barandilla.
  const roof = 2.95;
  for (const x of [-2.25, -0.95, 0.95, 2.25]) wood.push(slab(0.13, roof - 0.3, 0.13, 0.02, { at: [x, 0.3 + (roof - 0.3) / 2, 3.18] }), ...[-1, 1].filter((k) => Math.abs(x + k * 0.3) < 2.3).map((k) => slab(0.07, 0.5, 0.07, 0.01, { at: [x + k * 0.17, roof - 0.3, 3.18], turn: [0, 0, -k * 0.78] })));
  for (const k of [-1, 1]) { wood.push(slab(1.3, 0.08, 0.09, 0.01, { at: [k * 1.6, 1.05, 3.18] }), slab(1.3, 0.07, 0.07, 0.01, { at: [k * 1.6, 0.5, 3.18] })); for (let i = 0; i < 5; i++) wood.push(slab(0.05, 0.56, 0.05, 0.01, { at: [k * (1.12 + i * 0.24), 0.78, 3.18] })); }
  if (hotel) {
    wood.push(slab(4.9, 0.14, 1.7, 0.02, { at: [0, roof + 0.05, 2.52] }), slab(4.8, 0.08, 0.09, 0.01, { at: [0, roof + 0.92, 3.26] }));
    for (let i = 0; i < 17; i++) wood.push(slab(0.05, 0.84, 0.05, 0.01, { at: [-2.3 + i * 0.2875, roof + 0.5, 3.26] }));
  } else for (let i = 0; i < 16; i++) wood.push(slab(0.3, 0.05, 1.85, 0.01, { at: [-2.32 + i * 0.31, roof + 0.16, 2.5], turn: [0.17, 0, 0], color: ['#ffffff', '#c8b8a4', '#e4d8c8'][i % 3]! }));
  const at = kind === 0 ? [0, tall + 0.62, 1.76] : hotel ? [0, tall + 0.46, 1.76] : kind === 2 ? [0, tall - 0.42, 1.74] : [0, tall + 0.4, 1.76];
  const sign = piece(new PlaneGeometry(kind === 2 ? 2.4 : 3, kind === 2 ? 0.55 : 0.69), { at: at as [number, number, number] }, true);
  return { walls, trim, wood, glass, iron, sign };
}

export class Town extends StudioWorld {
  readonly bits;
  private readonly shops: Prop[];
  private readonly heaven = new Heaven(95);
  private readonly lamps = [-1, 1].map(() => new PointLight('#ffb060', 0, 15, 1.7));
  private readonly panes = new MeshStandardMaterial({ color: '#28343a', roughness: 0.1, metalness: 0.4, emissive: '#ffa850', emissiveIntensity: 0, vertexColors: true });
  constructor() {
    super({ mood: MOODS[0]!, near: 22, far: 90, sun: [-6.5, 8.5, 7], shadow: 13, detail: 2048 });
    this.look = LOOKS[0]!;
    this.surroundings = studio(dome('#8ca0b0', '#c0ac90', '#5c4430', 0.8), [[[-30, 32, 30], 20, 16, '#ffe8c8', 6], [[30, 20, 10], 10, 26, '#dce4e8', 1.6]]);
    const s = this.scene;
    s.add(this.heaven, ...this.lamps);
    this.lamps.forEach((lamp, i) => lamp.position.set(i ? 3.1 : -3.1, 2.7, i ? -6.4 : -0.6));
    const [boards, beam, soil, rock] = [siding(), timber(), dirt(), rockSkin()];
    const wood = (color: string) => textured(beam, { color });
    const arid = () => new MeshStandardMaterial({ map: rock.map, normalMap: rock.normalMap, roughness: 1, vertexColors: true });
    const iron = () => std('#3c3834', 0.5, 0.75);
    const half = Math.PI / 2;
    const picture = (name: string, back = false) => new Prop(s, [{ shadow: false, pieces: [piece(new PlaneGeometry(2.34, 1.5), { at: [0, 0, back ? -0.09 : 0.09], turn: [back ? Math.PI : 0, 0, 0] }, true)], material: new MeshStandardMaterial({ map: poster(name), roughness: 0.85, vertexColors: true }) }]);
    this.shops = [0, 1, 2, 3].map((kind) => {
      const { walls, trim, wood: planks, glass, iron: metal, sign } = store(kind);
      return new Prop(s, [
        { tint: true, pieces: walls, material: textured(boards) }, { pieces: trim, material: std(['#c8b898', '#c0b49c', '#a8a090', '#3c3028'][kind]!, 0.9) }, { pieces: planks, material: wood('#b49878') }, { pieces: glass, material: this.panes }, { pieces: metal, material: std('#b08c48', 0.35, 0.9) },
        { pieces: [sign], shadow: false, material: new MeshStandardMaterial({ map: shopSign(kind), roughness: 0.85, vertexColors: true }) },
      ], 3);
    });
    const swirl = (r: number, h: number, y: number): Piece[] => Array.from({ length: 13 }, (_, i) => { const t = i / 12; const a = t * 11; const q = r * (1 - t * 0.86); return orb(r * (0.42 - t * 0.2), { at: [Math.cos(a) * q * 0.62, y + t * h, Math.sin(a) * q * 0.62], scale: [1, 0.8, 1] }, 14); });
    const pie = (crust: MeshStandardMaterial, cream: MeshPhysicalMaterial, tin: MeshStandardMaterial) => [
      { pieces: [turned([[0, -0.005], [0.2, 0], [0.265, 0.075], [0.28, 0.08], [0.275, 0.085], [0.19, 0.012], [0, 0.01]], {}, 36)], material: tin },
      { pieces: [turned([[0.2, 0.012], [0.255, 0.075], [0.235, 0.1], [0, 0.1]], {}, 36), ...Array.from({ length: 26 }, (_, i) => orb(0.032, { at: [Math.cos(i * 0.2417) * 0.25, 0.096, Math.sin(i * 0.2417) * 0.25], scale: [1, 0.8, 1], color: i % 2 ? '#ffffff' : '#d0b8a0' }, 10))], material: crust },
      { pieces: [...swirl(0.2, 0.1, 0.13), stone(0.2, 0.1, 5, 3, { at: [0, 0.105, 0], scale: [1, 0.3, 1] })], material: cream },
      { pieces: [orb(0.036, { at: [0, 0.27, 0] }, 14)], material: new MeshPhysicalMaterial({ color: '#8c1014', roughness: 0.15, clearcoat: 1, vertexColors: true }) },
    ];
    const cream = (color: string) => new MeshPhysicalMaterial({ color, roughness: 0.45, sheen: 0.3, vertexColors: true });
    this.bits = {
      land: new Prop(s, [{ tint: true, pieces: [ground(150, 130, 50, 44, false).translate(0, -0.2, -32)], material: textured(soil) }]),
      road: new Prop(s, [{ tint: true, pieces: [ground(9.4, 60, 64, 110, true).translate(0, 0, -20)], material: textured(soil) }]),
      pebble: new Prop(s, [{ tint: true, pieces: [stone(0.08, 0.3, 4, 2, { scale: [1.2, 0.6, 1] })], material: std('#b0a090', 0.95) }], 60),
      mesa: new Prop(s, [{ tint: true, pieces: butte(), material: arid() }], 8), boulder: new Prop(s, [{ tint: true, pieces: boulders(), material: arid() }], 16),
      cactus: new Prop(s, [{ tint: true, pieces: saguaro(), material: std('#5c6c40', 0.9) }], 14), grass: new Prop(s, [{ tint: true, pieces: tuft('grass'), material: foliage('grass') }], 40),
      barrel: new Prop(s, [{ pieces: [turned([[0, 0], [0.27, 0], [0.33, 0.22], [0.35, 0.45], [0.33, 0.68], [0.27, 0.9], [0.24, 0.9], [0.24, 0.84], [0, 0.84]], {}, 20)], material: wood('#a07850') }, { pieces: [0.12, 0.3, 0.6, 0.78].map((y) => turned([[0.3 + Math.min(y, 0.9 - y) * 0.13, y - 0.03], [0.315 + Math.min(y, 0.9 - y) * 0.13, y], [0.3 + Math.min(y, 0.9 - y) * 0.13, y + 0.03]])), material: iron() }], 10),
      crate: new Prop(s, [{ pieces: [slab(0.8, 0.66, 0.6, 0.02, { at: [0, 0.33, 0] }), ...[-1, 1].flatMap((k) => [slab(0.1, 0.7, 0.66, 0.01, { at: [k * 0.37, 0.34, 0], color: '#c0b09c' }), slab(0.84, 0.1, 0.66, 0.01, { at: [0, 0.34 + k * 0.29, 0], color: '#c0b09c' })])], material: wood('#b89468') }], 8),
      trough: new Prop(s, [{ pieces: [slab(2, 0.08, 0.6, 0.01, { at: [0, 0.22, 0] }), ...[-1, 1].flatMap((k) => [slab(2, 0.4, 0.07, 0.01, { at: [0, 0.4, k * 0.28] }), slab(0.07, 0.44, 0.6, 0.01, { at: [k * 0.98, 0.4, 0] }), slab(0.14, 0.22, 0.7, 0.01, { at: [k * 0.7, 0.1, 0] })])], material: wood('#94785c') }, { pieces: [block(1.9, 0.02, 0.5, { at: [0, 0.52, 0] })], material: new MeshPhysicalMaterial({ color: '#2c3c3c', roughness: 0.05, metalness: 0.4, vertexColors: true }) }], 3),
      hitch: new Prop(s, [{ pieces: [...[-1, 1].map((k) => rod(0.07, 0.08, 1.2, { at: [k * 0.95, 0.6, 0] }, 10)), rod(0.055, 0.06, 2.3, { at: [0, 1.05, 0], turn: [0, 0, half] }, 10)], material: wood('#8c7054') }], 6),
      wheel: new Prop(s, [{ pieces: [ring(0.62, 0.045), ...Array.from({ length: 6 }, (_, i) => rod(0.026, 0.026, 1.24, { turn: [0, 0, i * 0.5236] }, 8)), rod(0.12, 0.12, 0.2, { turn: [half, 0, 0] }, 14)], material: wood('#a08464') }, { pieces: [ring(0.665, 0.018)], material: iron() }], 4),
      lantern: new Prop(s, [{ pieces: [turned([[0.05, 0.3], [0.11, 0.24], [0.12, 0.22], [0.07, 0.22]]), rod(0.1, 0.12, 0.05, { at: [0, -0.02, 0] }), ring(0.08, 0.009, { at: [0, 0.36, 0] }), ...[0, 1, 2, 3].map((i) => rod(0.007, 0.007, 0.24, { at: [Math.cos(i * half) * 0.095, 0.11, Math.sin(i * half) * 0.095] }, 6))], material: iron() }, { tint: true, shadow: false, pieces: [orb(0.065, { at: [0, 0.1, 0], scale: [1, 1.35, 1] }, 14)], material: bright(1) }], 10),
      tower: new Prop(s, [{ pieces: [...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [slab(0.2, 5, 0.2, 0.02, { at: [a * 1.05, 2.5, b * 1.05] })])), ...[0, 1, 2, 3].flatMap((i) => [1, -1].map((k) => slab(0.1, 3.4, 0.08, 0.01, { at: [0, 2.6, 0], turn: [0, 0, k * 0.72] }).translate(0, 0, 1.07).rotateY(i * half))), slab(2.9, 0.16, 2.9, 0.02, { at: [0, 5, 0] }), turned([[0, 5.08], [1.42, 5.08], [1.42, 7.3], [0, 7.3]], {}, 28), turned([[1.7, 7.25], [0, 8.4]], {}, 28)], material: wood('#94745a') }, { pieces: [5.4, 6.1, 6.9].map((y) => ring(1.44, 0.03, { at: [0, y, 0], turn: [half, 0, 0] })), material: iron() }]),
      // Castillete y vagoneta de la mina
      mine: new Prop(s, [{ pieces: [...[-1, 1].flatMap((k) => [slab(0.24, 9, 0.24, 0.02, { at: [k * 1.3, 4.4, 0], turn: [0, 0, k * 0.13] }), slab(0.2, 10, 0.2, 0.02, { at: [k * 0.9, 4.2, 2.4], turn: [-0.5, 0, 0] })]), ...[1.6, 3.6, 5.6, 7.6].map((y) => slab(3.3 - y * 0.26, 0.16, 0.16, 0.02, { at: [0, y, 0] })), slab(1.8, 0.2, 1.2, 0.02, { at: [0, 8.8, 0] })], material: wood('#7c6450') }, { pieces: [ring(0.8, 0.07, { at: [0, 9.4, 0] }), ...[0, 1, 2].map((i) => rod(0.03, 0.03, 1.6, { at: [0, 9.4, 0], turn: [0, 0, i * 1.047] }, 6))], material: iron() }]),
      cart: new Prop(s, [{ pieces: [slab(1.5, 0.8, 1, 0.06, { at: [0, 0.85, 0] }), slab(1.6, 0.08, 1.1, 0.02, { at: [0, 1.25, 0] }), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => rod(0.22, 0.22, 0.1, { at: [a * 0.45, 0.24, b * 0.42], turn: [half, 0, 0] }, 18))), ...[-1, 1].map((k) => slab(16, 0.08, 0.07, 0.01, { at: [4, 0.02, k * 0.42] }))], material: iron() }, { pieces: [stone(0.62, 0.3, 8, 3, { at: [0, 1.2, 0], scale: [1.1, 0.5, 0.75] })], material: std('#d0ccc0', 0.7) }]),
      weed: new Prop(s, [{ pieces: Array.from({ length: 26 }, (_, i) => cable(Array.from({ length: 6 }, (_v, j) => { const a = i * 2.4 + j * 0.9; const b = i * 1.1 + j * 0.5; const r = 0.42 + ((i * 7 + j * 3) % 5) * 0.03; return [Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r] as const; }), 0.009)), material: std('#a08454', 1) }], 2),
      gate: new Prop(s, [{ pieces: [...[-1, 1].flatMap((k) => [rod(0.17, 0.23, 5.5, { at: [k * 3.3, 2.7, 0] }, 14), rod(0.09, 0.1, 1.5, { at: [k * 2.82, 4.55, 0], turn: [0, 0, k * 0.75] }, 10)]), rod(0.15, 0.17, 7.8, { at: [0, 5.06, 0], turn: [0, 0, half] }, 14)], material: wood('#8c6c50') }, { pieces: [-1, 1].flatMap((k) => [...[0, 1, 2].map((i) => ring(0.055, 0.014, { at: [k * 0.98, 4.5 + i * 0.1 + 0.06, 0], turn: [0, i % 2 ? half : 0, 0] })), ...[-1, 1].map((d) => rod(0.2, 0.2, 0.07, { at: [k * 3.3, 5.06 + d * 0.22, 0] }, 14))]), material: iron() }]),
      board: new Prop(s, [{ pieces: [slab(2.56, 1.72, 0.13, 0.02), ...[-1, 1].map((k) => slab(0.12, 1.76, 0.2, 0.02, { at: [k * 1.22, 0, 0], color: '#b8a490' }))], material: wood('#7c5c42') }]),
      back: picture('back', true), pie: picture('pie'), left: picture('left'), right: picture('right'), cactusSign: picture('cactus'), cow: picture('cow'), boot: picture('boot'),
      tart: new Prop(s, pie(std('#b87c40', 0.7), cream('#ece4d4'), std('#a8a8a4', 0.35, 0.9)), 3), gold: new Prop(s, pie(std('#d8a038', 0.3, 0.9), cream('#f4dc98'), std('#c89030', 0.28, 0.95)), 2),
    };
  }
  private get props() { return [...Object.values(this.bits), ...this.shops]; }
  begin(from: number, to: number, t: number, time: number) {
    for (const b of this.props) b.begin();
    this.blend(MOODS[from]!, MOODS[to]!, t);
    const near = t > 0.5 ? to : from;
    this.look = LOOKS[near]!;
    this.heaven.blend(SKIES[from]!, SKIES[to]!, t, this.fog.color);
    this.heaven.update(time);
    const lamp = lerp(LAND[from]!.lamp, LAND[to]!.lamp, t);
    this.lamps.forEach((light, i) => { light.intensity = lamp * (30 + Math.sin(time * 7 + i * 4) * 1.6 + Math.sin(time * 17 + i) * 0.9); });
    this.panes.emissiveIntensity = lamp * 1.1;
    return lamp;
  }
  shop(kind: number, x: number, z: number, ry: number, color: string) { this.shops[kind]!.put(x, 0, z, { ry, color }); }
  flush() { for (const b of this.props) b.flush(); }
}
export const glow = (k: number) => WARM.setRGB(0.3 + k * 1.5, 0.22 + k * 1.05, 0.14 + k * 0.5).getStyle();
const WARM = new Color();
