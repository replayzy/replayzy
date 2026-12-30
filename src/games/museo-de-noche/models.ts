import { AdditiveBlending, MeshBasicMaterial, MeshPhysicalMaterial, PointLight, SpotLight } from 'three';
import { clamp } from '@/game-kit/math';
import { bright, model } from '@/game-kit/three';
import type { Mood } from '@/game-kit/three';
import { block, blendTone, cable, cut, dome, fbm, Haze, join, Mirror, noise, orb, piece, print, Prop, ring, rod, slab, strut, studio, StudioWorld, surface, tone, turned } from '@/game-kit/studio';
import type { Look, Piece, Surface, Tone, Triple } from '@/game-kit/studio';
import { brass, EXHIBITS, marble, paint } from './exhibits';
import { canvas } from './paintings';
import type { Room } from './patrol';

const times = (c: Tone, k: number): Tone => [c[0] * k, c[1] * k, c[2] * k];
const HALF = Math.PI / 2;
/** De noche: luna por el lucernario y muy poca luz de sala. */
const night = (sky: string, above: string, below: string): Mood => ({ sky, above, below, sun: '#b4ccf4', ambient: 2.3, power: 2.9 });
export const MOODS: readonly Mood[] = [night('#0c0c12', '#8c98c0', '#544038'), night('#100e0c', '#98a0b8', '#6c5438'), night('#0a100e', '#88a4a8', '#3c4434'), night('#080a12', '#8494c4', '#303c5c'), night('#060e12', '#7ca4b8', '#28484c'), night('#0e0a10', '#9c94bc', '#50343c')];
export const LOOK: Look = { exposure: 1.2, bloom: 0.26, threshold: 0.95, vignette: 0.42, grain: 0.035, contrast: 1.08, saturation: 1, shades: '#dce4ff', lights: '#fff4e4' };
/** Suelo, pared y remates de cada exposición. */
export const WING = [
  { floor: ['#a87c54', '#9c7048'], wall: '#6c2028', trim: '#c09048' }, { floor: ['#b89c70', '#a88c60'], wall: '#b08c58', trim: '#6c4828' }, { floor: ['#74806c', '#687460'], wall: '#3c5444', trim: '#6c4c30' },
  { floor: ['#6c7484', '#606878'], wall: '#26304c', trim: '#94a0b0' }, { floor: ['#74949c', '#68888f'], wall: '#1c4c58', trim: '#c8d0cc' }, { floor: ['#c8c0b8', '#4c444c'], wall: '#48203c', trim: '#c8a050' },
] as const;
/** Obras del museo, con su foto. */
export const ARTS = ['La Rana Lisa', 'El Grillo', 'Los Girasueños', 'Noche de quesos', 'El Pensador de siestas', 'La Gran Ola de sopa'] as const;

/** Espiga de roble encerado. */
const parquet = () => surface('museo-espiga', {
  size: 1024, depth: 1.4,
  height: (u, v) => { const [n, w] = [8, 4]; const col = Math.floor(u * n); const x = (u * n) % 1; const slant = (v * n * w) / 4 + (col % 2 ? x : 1 - x); const edge = Math.min(slant * 1 % 1, 1 - (slant % 1), x * 2, (1 - x) * 2); return clamp(edge * 22, 0, 1) * 0.8 + noise(u * 40, v * 40, 3, 40) * 0.1; },
  color: (u, v, h) => { const n = 8; const col = Math.floor(u * n); const x = (u * n) % 1; const slant = v * n + (col % 2 ? x : 1 - x); const id = noise(col * 3.7, (Math.floor(slant) % n) * 2.9, 5); const along = col % 2 ? v * n - x : v * n + x; const grain = fbm(slant * 22, along * 2.2, 3); return times(blendTone(tone('#8c8078'), tone('#f0e8e0'), grain * 0.7 + id * 0.4), 0.4 + h * 0.65); },
  rough: (_, __, h) => 0.3 + (1 - h) * 0.5,
});
const slabs = () => surface('museo-losa', {
  size: 512, depth: 1.2,
  height: (u, v) => clamp(Math.min(u, 1 - u, v, 1 - v) * 90, 0, 1) * 0.6 + fbm(u * 9, v * 9, 4, { period: 9 }) * 0.35,
  color: (u, v, h) => times([1, 1, 1], (0.78 + fbm(u * 5, v * 5, 5, { period: 5 }) * 0.28) * (0.55 + h * 0.5)), rough: (u, v, h) => 0.3 + (1 - h) * 0.35 + fbm(u * 7, v * 7, 3, { period: 7 }) * 0.08,
});
/** Tela adamascada: el dibujo se nota por el brillo del hilo. */
const damask = () => surface('museo-damasco', {
  size: 512, depth: 1.6,
  height: (u, v) => { let best = 0; for (const [a, b] of [[0.5, 0.5], [0, 0], [1, 0], [0, 1], [1, 1]] as const) { const [x, y] = [Math.abs(u - a) * 2, (v - b) * 2]; const r = Math.hypot(x * 1.5, y); const t = Math.atan2(y, x * 1.5); const petal = 0.42 + 0.24 * Math.cos(t * 6) + 0.12 * Math.cos(t * 2); best = Math.max(best, clamp((petal - r) * 14, 0, 1) - clamp((petal * 0.72 - r) * 14, 0, 1) + clamp((petal * 0.45 - r) * 14, 0, 1)); } return best * 0.7 + (Math.sin(u * 1600) + 1) * 0.06; },
  color: (_, __, h) => times([1, 1, 1], 0.62 + h * 0.55), rough: (_, __, h) => 0.85 - h * 0.35,
});
const plaster = () => surface('museo-yeso', { size: 512, depth: 2.4, height: (u, v) => fbm(u * 8, v * 8, 5, { period: 8 }), color: (u, v, h) => times([1, 1, 1], 0.7 + h * 0.4 + (fbm(u * 2, v * 2, 3, { period: 2 }) - 0.5) * 0.3), rough: () => 0.86 });
const FLOORS: readonly (() => Surface)[] = [parquet, slabs, slabs, slabs, () => marble('museo-terrazo', '#f0f0ec', '#a8b0b0'), () => marble('museo-losa-fina', '#f4f0ec', '#8c8488')];

/** Mancha de luz sin borde, para los apliques. */
const pool = () => print('museo-mancha', 256, 256, (ctx) => { const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 126); for (const [t, a] of [[0, 1], [0.25, 0.72], [0.55, 0.26], [0.8, 0.06], [1, 0]] as const) g.addColorStop(t, `rgb(${255 * a} ${255 * a} ${255 * a})`); ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, 256, 256); ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256); });
/** Casilla vigilada: velo de luz y filo nítido, para que se lea sin dudas. */
const watched = () => print('museo-vigilada', 256, 256, (ctx) => { ctx.fillStyle = 'rgb(92 92 92)'; ctx.fillRect(0, 0, 256, 256); ctx.strokeStyle = 'rgb(225 225 225)'; ctx.lineWidth = 9; ctx.strokeRect(12, 12, 232, 232); });
const glow = (map: ReturnType<typeof print> | null, opacity = 1) => new MeshBasicMaterial({ map, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, vertexColors: true, fog: false });
const flat = (w: number, d: number): Piece => { const g = block(w, 0.001, d); const [uv, spot] = [g.getAttribute('uv'), g.getAttribute('position')]; for (let i = 0; i < uv.count; i++) uv.setXY(i, spot.getX(i) / w + 0.5, 0.5 - spot.getZ(i) / d); return g; };
const poster = (w: number, h: number, at: Triple = [0, 0, 0]): Piece => { const g = block(w, h, 0.004); const [uv, spot] = [g.getAttribute('uv'), g.getAttribute('position')]; for (let i = 0; i < uv.count; i++) uv.setXY(i, spot.getX(i) / w + 0.5, spot.getY(i) / h + 0.5); return piece(g, { at }, true); };
/** Friso de jeroglíficos. */
const glyphs = () => print('museo-friso', 1024, 160, (ctx) => {
  ctx.fillStyle = '#c8a468'; ctx.fillRect(0, 0, 1024, 160); ctx.fillStyle = '#28486c'; ctx.fillRect(0, 0, 1024, 14); ctx.fillRect(0, 146, 1024, 14); ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let i = 0; i < 13; i++) { const c = ['#7c2c1c', '#28486c', '#3c2818', '#3c6444'][i % 4]!; ctx.save(); ctx.translate(44 + i * 78, 80); ctx.fillStyle = ctx.strokeStyle = c; ctx.beginPath();
    if (i % 6 === 0) { ctx.ellipse(0, -2, 28, 15, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -2, 9, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(-6, 14); ctx.lineTo(-12, 42); ctx.moveTo(10, 13); ctx.quadraticCurveTo(26, 40, 34, 26); ctx.stroke(); }
    else if (i % 6 === 1) { ctx.ellipse(0, -24, 11, 17, 0, 0, 7); ctx.moveTo(0, -6); ctx.lineTo(0, 46); ctx.moveTo(-22, 6); ctx.lineTo(22, 6); ctx.stroke(); }
    else if (i % 6 === 2) { ctx.moveTo(-26, 42); ctx.quadraticCurveTo(-20, -4, 4, -14); ctx.lineTo(8, -34); ctx.lineTo(26, -28); ctx.lineTo(18, -16); ctx.quadraticCurveTo(22, 18, 0, 26); ctx.lineTo(4, 44); ctx.lineTo(-4, 44); ctx.lineTo(-7, 27); ctx.fill(); }
    else if (i % 6 === 3) { for (const y of [-26, 0, 26]) { ctx.moveTo(-30, y); for (let k = 1; k < 7; k++) ctx.lineTo(-30 + k * 10, y + (k % 2 ? -9 : 0)); } ctx.stroke(); }
    else if (i % 6 === 4) { ctx.arc(0, -16, 19, 0, 7); ctx.fill(); ctx.fillRect(-28, 14, 56, 9); ctx.fillRect(-20, 30, 40, 9); }
    else { for (const x of [-16, 0, 16]) { ctx.moveTo(x, 44); ctx.quadraticCurveTo(x - 5, 0, x + 6, -38); } ctx.stroke(); }
    ctx.restore(); }
});
const exitSign = () => print('museo-salida', 512, 192, (ctx) => {
  ctx.fillStyle = '#0c7c40'; ctx.fillRect(0, 0, 512, 192); ctx.fillStyle = ctx.strokeStyle = '#f0fff4'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.arc(150, 42, 17, 0, 7); ctx.fill(); ctx.lineWidth = 19; ctx.beginPath(); ctx.moveTo(142, 74); ctx.lineTo(126, 112); ctx.lineTo(158, 134); ctx.lineTo(146, 172); ctx.moveTo(126, 112); ctx.lineTo(100, 142); ctx.lineTo(66, 142); ctx.moveTo(142, 74); ctx.lineTo(176, 92); ctx.lineTo(200, 80); ctx.moveTo(140, 74); ctx.lineTo(106, 78); ctx.lineTo(90, 104); ctx.stroke();
  ctx.fillRect(232, 24, 74, 146); ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(350, 96); ctx.lineTo(464, 96); ctx.moveTo(426, 56); ctx.lineTo(466, 96); ctx.lineTo(426, 136); ctx.stroke();
});
/** Hoja larga de palmera de salón, con sus folíolos. */
const frond = (long: number, droop: number, seed: number): Piece[] => { const at = (t: number): Triple => [0, long * (t * 0.95 - t * t * droop * 0.45), long * t * t * droop]; return [cable([at(0), at(0.33), at(0.66), at(1)], 0.007, { color: '#5c6c34' }), ...Array.from({ length: 11 }, (_, i) => [-1, 1].map((k) => { const t = 0.28 + i * 0.07; const [, y, z] = at(t); const l = long * (0.34 - Math.abs(t - 0.6) * 0.36) * (0.9 + noise(i, seed, 3) * 0.25); return cut([[0, 0], [0.016, l * 0.4], [0, l], [-0.016, l * 0.4]], 0.003, 0, { color: noise(i * 3, seed * 7, 2) > 0.5 ? '#3c6430' : '#2c5028' }).rotateX(0.35).rotateZ(-k * (1.15 - t * 0.5)).translate(0, y, z); })).flat()]; };

/** Sala del museo en corte: paredes, obras, vitrinas y lo que vigila. */
export class Museum extends StudioWorld {
  override readonly mirror = new Mirror();
  override readonly haze = new Haze();
  readonly beams: SpotLight[];
  /** Luz suave que acompaña a Mapi, para no perderla de vista. */
  readonly follow = new PointLight('#c8d8ff', 2.4, 3, 1.4);
  readonly bits;
  readonly arts: Map<number, Prop>;
  readonly shown: Prop[];
  constructor(room: Room, zone: number, arts: readonly number[]) {
    super({ mood: MOODS[zone]!, near: 26, far: 60, sun: [-4.5, 13, 5], shadow: 9, detail: 2048 });
    this.look = LOOK;
    this.contact = { reach: 0.34, power: 0.85 };
    this.surroundings = studio(dome('#28304c', '#1c1c28', '#241c18', 0.9), [[[-12, 22, 6], 9, 14, '#a8c0f0', 2.4], [[14, 12, -10], 5, 3, '#ffd8a0', 2.2], [[-16, 8, -12], 4, 3, '#ffd8a0', 1.8]]);
    this.mirror.uniforms.wetness.value = 1;
    Object.assign(this.haze, { density: 0.022, height: 2.5 });
    this.haze.color.set('#141a28');
    const s = this.scene;
    const { cols, rows, walls } = room;
    const look = WING[zone]!;
    const skin = FLOORS[zone]!();
    const spot = (cell: number): [number, number, number, number] => [(cell % cols) - (cols - 1) / 2, Math.floor(cell / cols) - (rows - 1) / 2, cell % cols, Math.floor(cell / cols)];
    const inside = (cell: number) => cell >= 0 && cell < walls.length && !walls[cell];

    // Suelo: una pieza por casilla, alternando un poco el tono; alrededor sigue la galería, más oscura.
    const ground = this.mirror.polish(new MeshPhysicalMaterial({ map: skin.map, normalMap: skin.normalMap, roughnessMap: skin.roughnessMap, roughness: skin.roughnessMap ? 1 : 0.24, vertexColors: true }), 0.5);
    const tiles = walls.flatMap((wall, cell) => { if (wall) return []; const [x, y, col, row] = spot(cell); return [slab(0.988, 0.12, 0.988, 0.006, { at: [x, -0.06, y], color: look.floor[(col + row) % 2]! })]; });
    const outside = block(64, 0.2, 64, { at: [0, -0.2, 0], color: look.floor[1] }); { const color = outside.getAttribute('color'); for (let i = 0; i < color.count; i++) color.setXYZ(i, color.getX(i) * 0.42, color.getY(i) * 0.42, color.getZ(i) * 0.46); }
    const floor = model(join([...tiles, outside]), ground);
    floor.castShadow = false;
    s.add(floor);
    this.mirror.hidden.push(floor);

    const [body, top, trims, friezes]: Piece[][] = [[], [], [], []];
    this.tops = walls.map(() => 0);
    walls.forEach((wall, cell) => {
      if (!wall) return;
      const [x, y, col, row] = spot(cell);
      if (![-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => col + dx >= 0 && col + dx < cols && inside(cell + dx + dy * cols)))) return;
      // Las que taparían una casilla por detrás se cortan bajas.
      const high = row > 0 && inside(cell - cols) ? 0.34 : 1.08;
      this.tops[cell] = high;
      // Los muros de fuera son finos, pegados a la sala.
      const span = (at: number, last: number): [number, number] => (at === 0 ? [0.36, 0.32] : at === last ? [0.36, -0.32] : [1, 0]);
      const [[sx, ox], [sz, oz]] = [span(col, cols - 1), span(row, rows - 1)];
      body!.push(block(sx, high + 0.1, sz, { at: [x + ox, high / 2 - 0.05, y + oz], color: look.wall }));
      top!.push(block(sx + 0.002, 0.02, sz + 0.002, { at: [x + ox, high + 0.01, y + oz], color: '#3c3730' }));
      for (const [i, [dx, dy]] of ([[0, 1], [1, 0], [0, -1], [-1, 0]] as const).entries()) {
        const next = cell + dx + dy * cols;
        const edge = col + dx < 0 || col + dx >= cols || row + dy < 0 || row + dy >= rows;
        if (edge || (walls[next] && this.near(room, next)) || (walls[next] && (sx < 1 || sz < 1))) continue;
        const side = (g: Piece) => g.translate(0, 0, 0.5).rotateY(i * HALF).translate(x, 0, y);
        trims!.push(side(slab(1.03, 0.1, 0.03, 0.008, { at: [0, 0.05, 0.012], color: look.trim })), side(slab(1.05, 0.045, 0.05, 0.012, { at: [0, high - 0.015, 0.016], color: look.trim })));
        if (high > 0.6) trims!.push(side(slab(1.02, 0.024, 0.024, 0.008, { at: [0, 0.3, 0.008], color: look.trim })));
        if (high > 0.6 && zone === 1 && i === 0) friezes!.push(side(poster(1, 0.156, [0, 0.96, 0.004])));
      }
    });
    const cover = zone === 0 || zone === 5 ? damask() : plaster();
    s.add(model(join(body!), new MeshPhysicalMaterial({ map: cover.map, normalMap: cover.normalMap, roughnessMap: cover.roughnessMap, roughness: 1, vertexColors: true })), model(join(top!), paint(0.9)), model(join(trims!), zone === 0 || zone === 5 ? paint(0.35, 0.75) : paint(0.45)));
    if (friezes!.length) s.add(model(join(friezes!), new MeshPhysicalMaterial({ map: glyphs(), roughness: 0.8, vertexColors: true })));

    // Montura del lucernario: no se ve, pero dibuja su sombra en el suelo.
    const grid = model(join([...Array.from({ length: 15 }, (_, i) => block(0.16, 0.05, 26, { at: [-10.5 + i * 1.5, 7, 0] })), ...Array.from({ length: 8 }, (_, i) => block(24, 0.05, 0.22, { at: [0, 7, -11 + i * 3.1] }))]), new MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    grid.receiveShadow = false;
    s.add(grid);
    this.beams = room.guards.map(() => { const light = new SpotLight('#ffe8b8', 17, 6.5, 0.36, 0.55, 1.1); s.add(light, light.target); return light; });

    s.add(this.follow);
    const metal = brass();
    const gilt = () => new MeshPhysicalMaterial({ color: '#b88c3c', roughness: 0.34, metalness: 0.85, vertexColors: true });
    const moulding = [0, 1, 2].flatMap((i) => { const [w, h, t, z] = [[0.94, 0.78, 0.035, 0], [0.88, 0.72, 0.045, 0.02], [0.78, 0.62, 0.022, 0.012]][i]! as [number, number, number, number]; return [-1, 1].flatMap((k) => [slab(w, t, 0.05 + z, 0.01, { at: [0, (k * (h - t)) / 2, z] }), slab(t, h, 0.05 + z, 0.01, { at: [(k * (w - t)) / 2, 0, z] })]); }).concat([-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [orb(0.05, { at: [a * 0.425, b * 0.345, 0.035], scale: [1, 1, 0.5] }, 14), orb(0.022, { at: [a * 0.425, b * 0.345, 0.062] }, 10)])), [-1, 1].map((b) => orb(0.045, { at: [0, b * 0.35, 0.036], scale: [1.7, 0.8, 0.5] }, 14)));
    this.arts = new Map(arts.map((art) => [art, new Prop(s, [{ pieces: [poster(0.76, 0.592, [0, 0, 0.012])], material: canvas(art) }, { pieces: moulding.map((g) => g.clone()), material: gilt() }], 3)]));
    this.shown = EXHIBITS[zone]!.map((make) => new Prop(s, make(), 8));
    const dark = (color: string, roughness = 0.45, metalness = 0.6) => paint(roughness, metalness, { color });
    const lit = (color: string, power: number) => { const m = bright(1); m.color.set(color).multiplyScalar(power); return m; };
    this.bits = {
      // Aplique del cuadro, cartela y caballete para los que no tienen pared detrás.
      picture: new Prop(s, [{ pieces: [cable([[0, 0.36, -0.03], [0, 0.45, 0.02], [0, 0.46, 0.1]], 0.009), rod(0.02, 0.02, 0.34, { at: [0, 0.455, 0.12], turn: [0, 0, HALF] }, 14), slab(0.17, 0.05, 0.012, 0.003, { at: [0, -0.44, 0.0] })], material: metal }, { shadow: false, pieces: [rod(0.011, 0.011, 0.31, { at: [0, 0.443, 0.128], turn: [0, 0, HALF] }, 10)], material: lit('#ffe4b0', 2.6) }], 3),
      easel: new Prop(s, [{ pieces: [strut([-0.33, 0, 0.14], [-0.05, 1.22, -0.05], 0.018), strut([0.33, 0, 0.14], [0.05, 1.22, -0.05], 0.018), strut([0, 0, -0.18], [0, 1.16, -0.06], 0.018), slab(0.86, 0.035, 0.07, 0.008, { at: [0, 0.31, 0.11] })], material: dark('#54361f', 0.55, 0) }], 3),
      halo: new Prop(s, [{ shadow: false, pieces: [flat(1, 1)], tint: true, material: glow(pool()) }], 40),
      watch: new Prop(s, [{ tint: true, shadow: false, pieces: [flat(0.985, 0.985)], material: glow(watched(), 0.8) }], 60),
      soon: new Prop(s, [{ tint: true, shadow: false, pieces: [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [block(0.2, 0.004, 0.028, { at: [a * 0.34, 0, b * 0.425] }), block(0.028, 0.004, 0.2, { at: [a * 0.425, 0, b * 0.34] })])), material: bright(0.95) }], 60),
      goal: new Prop(s, [{ tint: true, shadow: false, pieces: [ring(0.3, 0.011, { turn: [HALF, 0, 0], scale: [1, 1, 0.3] })], material: bright(0.95) }], 6),
      rug: new Prop(s, [{ shadow: false, pieces: [slab(0.82, 0.018, 0.7, 0.006, { at: [0, 0.008, 0] })], material: dark('#24352c', 0.98, 0) }], 1),
      turret: new Prop(s, [
        { pieces: [turned([[0, 0], [0.2, 0], [0.2, 0.025], [0.05, 0.05], [0.026, 0.08], [0.026, 0.78], [0, 0.78]], {}, 24), rod(0.05, 0.05, 0.07, { at: [0, 0.8, 0] }, 18), ...[-1, 1].map((k) => slab(0.016, 0.15, 0.06, 0.004, { at: [k * 0.085, 0.89, 0] }))], material: dark('#3c4046') },
        { pieces: [slab(0.15, 0.14, 0.32, 0.03, { at: [0, 0.94, 0.03], turn: [0.16, 0, 0] }), slab(0.18, 0.018, 0.38, 0.006, { at: [0, 1.02, 0.05], turn: [0.16, 0, 0] })], material: paint(0.4, 0, { color: '#c8c8c4', clearcoat: 0.3 }) },
        { pieces: [rod(0.052, 0.052, 0.03, { at: [0, 0.912, 0.195], turn: [HALF + 0.16, 0, 0] }, 24)], material: paint(0.04, 0.4, { color: '#0c1018', clearcoat: 1 }) },
        { shadow: false, pieces: [ring(0.05, 0.008, { at: [0, 0.91, 0.212], turn: [0.16, 0, 0] })], material: lit('#ffe8b8', 3.4) }, { shadow: false, pieces: [orb(0.011, { at: [0.055, 0.985, 0.18] }, 8)], material: lit('#ff2c20', 4) },
      ], 6),
      post: new Prop(s, [{ pieces: [-1, 1].flatMap((k) => [slab(0.06, 0.78, 0.09, 0.012, { at: [k * 0.455, 0.39, 0] }), slab(0.09, 0.03, 0.13, 0.008, { at: [k * 0.455, 0.015, 0] })]), material: dark('#24262c', 0.35) }, { shadow: false, pieces: [0.18, 0.4, 0.62].flatMap((y) => [-1, 1].map((k) => orb(0.014, { at: [k * 0.424, y, 0] }, 8))), material: lit('#ff3020', 1.8) }], 10),
      ray: new Prop(s, [{ shadow: false, pieces: [0.18, 0.4, 0.62].map((y) => block(0.85, 0.011, 0.011, { at: [0, y, 0] })), material: lit('#ff2818', 5) }, { shadow: false, pieces: [0.18, 0.4, 0.62].map((y) => block(0.85, 0.05, 0.05, { at: [0, y, 0] })), material: Object.assign(glow(null, 0.3), { color: tint('#ff2010') }) }], 10),
      plant: new Prop(s, [{ pieces: [turned([[0, 0], [0.17, 0], [0.24, 0.33], [0.265, 0.34], [0.265, 0.38], [0.225, 0.38], [0.21, 0.33], [0, 0.33]], {}, 32)], material: paint(0.3, 0, { color: '#28343c', clearcoat: 0.7 }) }, { pieces: [rod(0.215, 0.215, 0.02, { at: [0, 0.335, 0] }, 20)], material: paint(1, 0, { color: '#241a12' }) }, { pieces: Array.from({ length: 15 }, (_, i) => frond(0.66 + noise(i, 2, 5) * 0.34, 0.35 + (i % 4) * 0.2, i).map((g) => g.translate(0, 0.33, 0.03).rotateY(i * 2.4))).flat(), material: paint(0.55, 0, { side: 2 }) }], 8),
      key: new Prop(s, [{ pieces: [ring(0.085, 0.02, { at: [0, 0.17, 0] }), rod(0.016, 0.016, 0.3, { at: [0, -0.05, 0] }, 12), rod(0.028, 0.028, 0.03, { at: [0, 0.075, 0] }, 14), slab(0.075, 0.03, 0.018, 0.004, { at: [0.045, -0.17, 0] }), slab(0.055, 0.03, 0.018, 0.004, { at: [0.035, -0.11, 0] })], material: brass() }], 1),
      // La puerta gira sobre sus goznes: el origen está en la bisagra.
      leaf: new Prop(s, [{ pieces: [slab(0.94, 1.0, 0.07, 0.01, { at: [0.47, 0.5, 0] }), ...[0.27, 0.71].flatMap((y) => [0.27, 0.67].flatMap((x) => [slab(0.32, 0.34, 0.09, 0.02, { at: [x, y, 0] })]))], material: paint(0.42, 0, { color: '#5c3820', clearcoat: 0.3 }) }, { pieces: [-1, 1].flatMap((k) => [slab(0.06, 0.17, 0.012, 0.004, { at: [0.85, 0.5, k * 0.05] }), rod(0.012, 0.012, 0.11, { at: [0.82, 0.53, k * 0.075], turn: [0, 0, HALF] }, 10)]), material: brass() }], 3),
      jamb: new Prop(s, [{ pieces: [-1, 1].map((k) => slab(0.05, 1.06, 0.14, 0.01, { at: [k * 0.485, 0.53, 0] })), material: paint(0.45, 0, { color: '#3c2414' }) }], 3),
      exit: new Prop(s, [{ pieces: [-1, 1].map((k) => slab(0.05, 1.04, 0.1, 0.01, { at: [k * 0.43, 0.52, 0] })).concat(slab(0.91, 0.05, 0.1, 0.01, { at: [0, 1.04, 0] })), material: dark('#8c9094', 0.4) }, { pieces: [-1, 1].map((k) => slab(0.395, 1.0, 0.04, 0.008, { at: [k * 0.202, 0.5, -0.005] })), material: paint(0.45, 0.2, { color: '#4c5a54' }) }, { pieces: [slab(0.74, 0.035, 0.035, 0.01, { at: [0, 0.5, 0.045] }), ...[-1, 1].map((k) => slab(0.05, 0.08, 0.03, 0.008, { at: [k * 0.36, 0.5, 0.03] }))], material: dark('#b0b4b8', 0.25, 0.9) }], 1),
      sign: new Prop(s, [{ tint: true, shadow: false, pieces: [poster(0.56, 0.21, [0, 1.19, 0.02])], material: Object.assign(bright(1), { map: exitSign() }) }, { pieces: [slab(0.59, 0.24, 0.035, 0.008, { at: [0, 1.19, 0] })], material: dark('#28282c') }], 1),
      rope: new Prop(s, [{ pieces: [-0.65, 0.65].flatMap((x) => [turned([[0, 0], [0.12, 0], [0.12, 0.02], [0.03, 0.05], [0.017, 0.08], [0.017, 0.56], [0, 0.56]], { at: [x, 0, 0] }, 20), orb(0.036, { at: [x, 0.58, 0] }, 14)]), material: metal }, { pieces: [cable([[-0.65, 0.51, 0], [-0.4, 0.38, 0], [0, 0.31, 0], [0.4, 0.38, 0], [0.65, 0.51, 0]], 0.024)], material: paint(0.95, 0, { color: '#6c1824', sheen: 0.5 }) }], 14),
    };
  }
  /** Altura de cada pared, para saber dónde se puede colgar algo. */
  readonly tops: number[];
  private near({ cols, walls }: Room, cell: number) { return [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => { const c = cell + dx + dy * cols; const col = (cell % cols) + dx; return col >= 0 && col < cols && c >= 0 && c < walls.length && !walls[c]; })); }
  private get all() { return [...Object.values(this.bits), ...this.arts.values(), ...this.shown]; }
  begin() { this.haze.begin(); for (const b of this.all) b.begin(); }
  flush() { for (const b of this.all) b.flush(); }
}
function tint(css: string) { return bright(1).color.set(css); }
