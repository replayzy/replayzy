import { MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
import type { Material } from 'three';
import { blendMax, blendMin, blendTone, brick, cut, egg, melt, noise, piece, print, sculpt, slab, tinted, tone, tube, turned } from '@/game-kit/studio';
import type { Piece, Tone } from '@/game-kit/studio';
import type { Good } from './shop';

type Pen = CanvasRenderingContext2D;
type Layer = { pieces: Piece[]; material: Material };
const times = (c: Tone, k: number): Tone => [c[0] * k, c[1] * k, c[2] * k];
const matte = (roughness: number, clearcoat = 0) => new MeshPhysicalMaterial({ roughness, clearcoat, clearcoatRoughness: 0.25, vertexColors: true });
/** Etiqueta del cartón de leche. */
const milk = () => print('super-leche', 512, 512, (ctx) => {
  ctx.fillStyle = '#f0eee8'; ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#1c5494'; ctx.beginPath(); ctx.moveTo(0, 300); ctx.quadraticCurveTo(128, 236, 256, 300); ctx.quadraticCurveTo(384, 364, 512, 300); ctx.lineTo(512, 512); ctx.lineTo(0, 512); ctx.fill();
  ctx.textAlign = 'center'; ctx.font = '800 128px Georgia, sans-serif'; ctx.fillText('ALBA', 256, 190, 440);
  ctx.fillStyle = '#c03028'; ctx.fillRect(150, 216, 212, 12);
  ctx.fillStyle = '#f0eee8'; ctx.font = '700 86px Helvetica, sans-serif'; ctx.fillText('1 L', 256, 456);
});
/** Productos de la lista, modelados a unos 90 centímetros para que se distingan desde lejos. */
export const FOOD: Record<Good, () => Layer[]> = {
  tomate: () => {
    const skin = sculpt('super-tomate', (x, y, z) => { const a = Math.atan2(x, z); return egg([0, 0, 0], [0.42, 0.35, 0.42])(x, y, z) + Math.abs(Math.sin(a * 2.5 + 0.6)) ** 0.7 * -0.018 * Math.min(1, Math.hypot(x, z) * 4) + 0.075 * Math.exp(-((x * x + z * z) / 0.012)) * (y > 0 ? 1 : 0.4); }, [-0.48, -0.42, -0.48], [0.48, 0.42, 0.48], 0.022);
    return [
      { pieces: [tinted(skin, (x, y, z) => times(blendTone(tone('#b81c10'), tone('#c4581c'), Math.max(0, y - 0.12) * 1.6 * noise(x * 9, z * 9, 3)), 0.9 + noise(x * 22, y * 22, z * 22) * 0.14))], material: matte(0.28, 0.7) },
      { pieces: [...[0, 1, 2, 3, 4].map((i) => sheetLeaf(0.27, 0.05, '#3c6424', -0.45).rotateX(1.42).translate(0, 0.31, 0.02).rotateY(i * 1.257 + (i % 2) * 0.2)), turned([[0, 0.28], [0.035, 0.28], [0.028, 0.44], [0.04, 0.47], [0, 0.47]], { color: '#4c6c2c' }, 8)], material: matte(0.8) },
    ];
  },
  leche: () => [
    { pieces: [slab(0.5, 0.74, 0.5, 0.012, { at: [0, -0.08, 0] })].map((g) => { const [uv, spot, out] = [g.getAttribute('uv'), g.getAttribute('position'), g.getAttribute('normal')]; for (let i = 0; i < uv.count; i++) { const [nx, nz] = [out.getX(i), out.getZ(i)]; const along = Math.abs(nz) >= Math.abs(nx) ? spot.getX(i) * Math.sign(nz || 1) : -spot.getZ(i) * Math.sign(nx); uv.setXY(i, along * 2 + 0.5, (spot.getY(i) + 0.45) / 0.74); } return g; }), material: new MeshPhysicalMaterial({ map: milk(), roughness: 0.42, clearcoat: 0.3, vertexColors: true }) },
    { pieces: [cut([[-0.25, 0.29], [0.25, 0.29], [0.025, 0.47], [0.025, 0.56], [-0.025, 0.56], [-0.025, 0.47]], 0.49, 0.006, { color: '#e4e2dc' }), slab(0.06, 0.09, 0.5, 0.01, { at: [0, 0.53, 0], color: '#1c5494' })], material: matte(0.45, 0.2) },
    { pieces: [turned([[0, 0], [0.08, 0], [0.08, 0.05], [0, 0.05]], { at: [0.13, 0.385, 0], turn: [0, 0, -0.9], color: '#c03028' }, 16)], material: matte(0.4) },
  ],
  pan: () => {
    const loaf = sculpt('super-pan', (x, y, z) => {
      let d = egg([0, 0, 0], [0.6, 0.23, 0.25])(x, y, z);
      d = blendMax(d, -0.15 - y, 0.05);
      for (const c of [-0.34, -0.12, 0.1, 0.32]) d = blendMax(d, -tube([c - 0.07, 0.24, -0.17], [c + 0.09, 0.24, 0.17], 0.045)(x, y, z), 0.035);
      return d - noise(x * 14, y * 14, z * 14) * 0.012;
    }, [-0.66, -0.2, -0.3], [0.66, 0.28, 0.3], 0.02);
    const groove = (x: number, y: number, z: number) => Math.min(...[-0.34, -0.12, 0.1, 0.32].map((c) => tube([c - 0.07, 0.24, -0.17], [c + 0.09, 0.24, 0.17], 0.045)(x, y, z)));
    return [{ pieces: [tinted(loaf, (x, y, z) => times(blendTone(tone('#e4c48c'), blendTone(tone('#a0602c'), tone('#c88c48'), noise(x * 8, z * 8, 2)), Math.min(1, Math.max(0, groove(x, y, z) * 32 - 0.2))), 0.86 + noise(x * 40, y * 40, z * 40) * 0.24))], material: matte(0.82) }];
  },
  queso: () => {
    const wedge = sculpt('super-queso', (x, y, z) => {
      // Cuña de rueda, con la corteza en el arco y agujeros en los cortes.
      const r = Math.hypot(x + 0.5, z);
      let d = blendMax(blendMax(r - 0.98, Math.abs(y) - 0.2, 0.03), Math.abs(z) * 0.93 - (x + 0.5) * 0.37, 0.02);
      for (const [a, b, c, s] of [[0.1, 0.07, 0.235, 0.075], [-0.12, -0.06, 0.155, 0.055], [0.29, -0.07, 0.31, 0.05], [0.12, -0.03, -0.24, 0.08], [0.3, 0.08, -0.31, 0.055], [-0.06, 0.2, 0.02, 0.06], [0.24, 0.2, -0.08, 0.085]] as const) d = blendMax(d, s - Math.hypot(x - a, y - b, z - c), 0.012);
      return d;
    }, [-0.55, -0.24, -0.42], [0.52, 0.24, 0.42], 0.0165);
    return [{ pieces: [tinted(wedge, (x, y, z) => { const rind = Math.hypot(x + 0.5, z) > 0.945; return times(rind ? tone('#c0702c') : tone('#e4b440'), 0.92 + noise(x * 30, y * 30, z * 30) * 0.12); })], material: matte(0.46, 0.15) }];
  },
  'plátano': () => {
    const finger = (k: number) => { const s = k * 0.15; const p = (t: number): [number, number, number] => [-0.42 + t * 0.92, 0.2 - Math.sin(t * 2.6 + 0.25) * 0.36, s * (0.35 + Math.sin(t * Math.PI) * 1)]; return melt(0.02, tube(p(0), p(0.12), 0.035, 0.05), tube(p(0.12), p(0.34), 0.06, 0.095), tube(p(0.34), p(0.62), 0.095, 0.095), tube(p(0.62), p(0.86), 0.095, 0.065), tube(p(0.86), p(1), 0.05, 0.026)); };
    const all = [-1, 0, 1].map(finger);
    const hand = sculpt('super-platano', (x, y, z) => Math.min(...all.map((one) => one(x, y, z)), egg([-0.44, 0.13, 0], [0.07, 0.09, 0.07])(x, y, z)) + Math.abs(Math.sin(Math.atan2(y - 0.05, z) * 2.5)) * -0.006, [-0.56, -0.34, -0.36], [0.58, 0.34, 0.36], 0.0185);
    return [{ pieces: [tinted(hand, (x, y, z) => x < -0.4 ? tone('#6c5c24') : x > 0.44 ? tone('#3c2c18') : times(blendTone(tone('#e0b428'), tone('#8c9c30'), Math.max(0, -x - 0.18) * 1.6), noise(x * 24, y * 24, z * 24) > 0.74 ? 0.72 : 0.94 + noise(x * 8, y * 8, z * 8) * 0.12))], material: matte(0.48, 0.2) }];
  },
  huevos: () => {
    const tray = sculpt('super-huevera', (x, y, z) => { const cup = 0.05 * Math.cos(x * 20.9) * Math.cos((z - 0.075) * 20.9); return blendMax(blendMax(brick([0, -0.16, 0], [0.5, 0.13, 0.32], 0.05)(x, y, z), y + 0.1 - cup, 0.02), -brick([0, 0.0, 0], [0.45, 0.08, 0.27], 0.03)(x, y - cup * 0.4, z), 0.02) - noise(x * 60, y * 60, z * 60) * 0.006; }, [-0.54, -0.32, -0.36], [0.54, 0.02, 0.36], 0.019);
    const shell = (x: number, z: number, i: number) => piece(tinted(EGG(), (a, b, c) => times(tone(i % 3 ? '#c89470' : '#dcb894'), 0.94 + noise(a * 40, b * 40, c * 40) * 0.1)).clone(), { at: [x, 0.0, z], color: i % 3 ? '#c4906c' : '#d8b48c' });
    return [{ pieces: [tinted(tray, (x, y, z) => times(tone('#8c9490'), 0.82 + noise(x * 50, y * 50, z * 50) * 0.3))], material: matte(0.98) }, { pieces: [-0.375, -0.125, 0.125, 0.375].flatMap((x, i) => [-0.15, 0.15].map((z, j) => shell(x * 0.94, z, i * 2 + j))), material: matte(0.55, 0.1) }];
  },
  pescado: () => {
    const fish = sculpt('super-pescado', (x, y, z) => {
      const s = x / 0.62;
      const belly = 0.205 * Math.max(0.02, Math.max(0, 1 - s * s) ** 0.7) * (s > 0 ? 1 : 0.72 + 0.28 * (1 + s)) + (s < -0.62 ? 0.01 : 0);
      let d = Math.max(Math.hypot(y / Math.max(0.05, belly), z / Math.max(0.03, belly * 0.5)) - 1, -9) * Math.max(0.03, belly * 0.5);
      d = Math.max(d, Math.abs(x) - 0.6);
      const tail = Math.max(Math.abs(z) - 0.013, Math.abs(y) - 0.05 - (-x - 0.52) * 0.95, -x - 0.78 + Math.abs(y) * -0.25 + 0.05, x + 0.52);
      const top = Math.max(Math.abs(z) - 0.011, y - 0.29 + (x - 0.1) * -0.2, 0.05 - y, Math.abs(x - 0.02) - 0.16);
      const fin = tube([0.16, -0.02, 0.09], [0.02, -0.07, 0.16], 0.03, 0.012)(x, y, Math.abs(z));
      return blendMin(blendMin(d, Math.min(tail, top), 0.02), fin, 0.012);
    }, [-0.82, -0.3, -0.2], [0.66, 0.32, 0.2], 0.0165);
    return [{ pieces: [tinted(fish, (x, y, z) => {
      const eye = Math.hypot(x - 0.45, y - 0.045);
      if (Math.abs(z) > 0.03 && eye < 0.048) return eye < 0.025 ? [0.03, 0.03, 0.04] : [0.8, 0.74, 0.5];
      const scale = 0.85 + Math.abs(Math.sin(x * 58 + (Math.floor(y * 30) % 2) * 1.57) * Math.sin(y * 94)) * 0.3;
      const gill = Math.abs(x - 0.3 + y * y * 2) < 0.012 ? 0.5 : 1;
      return times(blendTone(tone('#c8d0d0'), tone('#34566c'), Math.min(1, Math.max(0, y * 7 + 0.35))), scale * gill);
    })], material: new MeshPhysicalMaterial({ roughness: 0.24, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.12, vertexColors: true }) }];
  },
  'piña': () => {
    const body = sculpt('super-pina', (x, y, z) => { const a = Math.atan2(x, z); const v = y * 15; const bump = Math.abs(Math.sin(a * 4 + v * 0.55)) * Math.abs(Math.sin(a * 4 - v * 0.55)); return egg([0, -0.12, 0], [0.29, 0.4, 0.29])(x, y, z) - bump * 0.035; }, [-0.36, -0.56, -0.36], [0.36, 0.32, 0.36], 0.0165);
    const leaves = Array.from({ length: 20 }, (_, i) => { const ring = i / 20; const lean = 0.95 - ring * 0.85; const long = 0.3 + ring * 0.2; const a = i * 2.4; const leaf = sheetLeaf(long, 0.05); leaf.rotateX(lean).translate(0, 0.2 + ring * 0.06, 0.05 * (1 - ring)).rotateY(a); return leaf; });
    return [{ pieces: [tinted(body, (x, y, z) => { const a = Math.atan2(x, z); const v = y * 15; const bump = Math.abs(Math.sin(a * 4 + v * 0.55)) * Math.abs(Math.sin(a * 4 - v * 0.55)); return blendTone(tone('#5c4418'), blendTone(tone('#c08424'), tone('#94902c'), Math.max(0, y + 0.1) * 1.4), Math.min(1, bump * 2.2)); })], material: matte(0.7) }, { pieces: leaves, material: Object.assign(matte(0.66), { side: 2 }) }];
  },
};
const EGG = () => sculpt('super-huevo', (x, y, z) => egg([0, 0, 0], [0.108 - y * 0.12, 0.15, 0.108 - y * 0.12])(x, y, z), [-0.14, -0.17, -0.14], [0.14, 0.17, 0.14], 0.018);
/** Hoja que nace en el origen y se curva hacia fuera. */
export const sheetLeaf = (long: number, wide: number, color = '#4c6c2c', droop = 0.5): Piece => {
  const leaf = cut([[0, 0], [wide * 0.7, long * 0.12], [wide, long * 0.35], [wide * 0.7, long * 0.7], [0, long], [-wide * 0.7, long * 0.7], [-wide, long * 0.35], [-wide * 0.7, long * 0.12]], 0.006, 0, { color });
  const spot = leaf.getAttribute('position');
  for (let i = 0; i < spot.count; i++) { const t = spot.getY(i) / long; spot.setZ(i, spot.getZ(i) + t * t * long * droop + Math.abs(spot.getX(i)) * 0.5); }
  leaf.computeVertexNormals();
  return leaf;
};
export const steel = () => new MeshStandardMaterial({ color: '#c0c4c8', roughness: 0.22, metalness: 0.95, vertexColors: true });

const shaded = (ctx: Pen, x: number, y: number, r: number, light: string, dark: string) => { const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, light); g.addColorStop(1, dark); return g; };
/** Dibujo del producto para la lista, en una caja de 50×50. */
export function product(ctx: Pen, good: Good) {
  const oval = (x: number, y: number, w: number, h: number, fill: string | CanvasGradient, turn = 0) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, w, h, turn, 0, 7); ctx.fill(); };
  const shape = (fill: string | CanvasGradient, points: readonly (readonly [number, number])[]) => { ctx.fillStyle = fill; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill(); };
  switch (good) {
    case 'tomate':
      oval(0, 4, 21, 18, shaded(ctx, 0, 4, 22, '#f07050', '#a81810'));
      for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(0, -11); ctx.rotate(-1.2 + i * 0.6); shape('#3c6c28', [[-3, 0], [0, -13], [3, 0]]); ctx.restore(); }
      break;
    case 'leche':
      shape('#dcd8cc', [[-13, -10], [-5, -21], [5, -21], [13, -10]]); shape('#f4f2ec', [[-13, -10], [13, -10], [13, 23], [-13, 23]]); shape('#1c5494', [[-13, 6], [0, 1], [13, 7], [13, 23], [-13, 23]]); shape('#1c5494', [[-5, -25], [5, -25], [5, -21], [-5, -21]]); shape('rgb(0 0 0 / .14)', [[7, -10], [13, -10], [13, 23], [7, 23]]);
      break;
    case 'pan':
      oval(0, 1, 25, 11, shaded(ctx, 0, 1, 25, '#d89c54', '#8c4c20'), -0.4); ctx.strokeStyle = '#ecd09c'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      for (const d of [-12, -2, 8]) { ctx.beginPath(); ctx.moveTo(d - 2, -d * 0.42 - 6); ctx.lineTo(d + 5, -d * 0.42 + 4); ctx.stroke(); }
      break;
    case 'queso':
      shape('#eec860', [[-23, 4], [14, -14], [23, 0]]); shape('#dca830', [[-23, 4], [23, 0], [23, 17], [-23, 18]]);
      for (const [x, y, r] of [[-8, 11, 4], [7, 9, 5], [17, 13, 2.5], [6, -5, 3]] as const) oval(x, y, r, r * 0.9, '#b07c1c');
      break;
    case 'plátano':
      for (const k of [0, 1]) { ctx.save(); ctx.rotate(k * -0.26); ctx.fillStyle = k ? '#e8c03c' : '#c89c24'; ctx.beginPath(); ctx.moveTo(-18, -15); ctx.quadraticCurveTo(-13, 22, 22, 12); ctx.quadraticCurveTo(24, 7, 18, 3); ctx.quadraticCurveTo(-2, 6, -10, -18); ctx.closePath(); ctx.fill(); ctx.restore(); }
      shape('#5c4c20', [[-20, -13], [-13, -23], [-9, -21], [-10, -12]]);
      break;
    case 'huevos':
      for (const d of [-14, 0, 14]) oval(d, -3, 7.5, 11, shaded(ctx, d, -3, 12, '#ecc8a4', '#b07c58'));
      shape('#7c8884', [[-24, 1], [24, 1], [20, 17], [-20, 17]]); shape('#94a09c', [[-24, 1], [24, 1], [23, 5], [-23, 5]]);
      break;
    case 'pescado':
      shape('#4c6c80', [[9, 0], [25, -13], [21, 0], [25, 13]]); oval(-4, 0, 20, 10, shaded(ctx, -4, 5, 22, '#d8dcd8', '#3c5c70')); oval(-15, -2, 2.4, 2.4, '#141414'); ctx.strokeStyle = 'rgb(20 40 56 / .6)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(-14, 0, 8, -0.9, 0.9); ctx.stroke();
      break;
    default:
      for (const a of [-0.7, -0.35, 0, 0.35, 0.7]) oval(Math.sin(a) * 13, -17 + Math.abs(a) * 3, 3.6, 11, a ? '#3c6024' : '#548030', a);
      oval(0, 7, 14, 17, shaded(ctx, 0, 7, 18, '#dca840', '#805018')); ctx.strokeStyle = 'rgb(80 48 16 / .55)'; ctx.lineWidth = 1.4;
      for (const d of [-10, -4, 2, 8, 14]) for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-10, 7 + d - k * 5); ctx.lineTo(10, 7 + d + k * 5); ctx.stroke(); }
  }
}
