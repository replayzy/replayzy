import { BufferAttribute, Color, DoubleSide, MeshStandardMaterial, PlaneGeometry, ShaderChunk, SRGBColorSpace } from 'three';
import type { Texture } from 'three';
import { clamp } from '../math';
import { cable, piece, rod, slab, stone, turned } from './model';
import type { Piece, Triple } from './model';
import { fbm, noise, ridge } from './noise';
import { blendTone, data, print, surface, tone } from './surface';

const gray = (v: number) => [v, v, v] as const;

export const asphalt = () => surface('asfalto', {
  size: 512, depth: 1.5,
  height: (u, v) => fbm(u * 110, v * 110, 2, { period: 110 }) * 0.4 + noise(u * 220, v * 220, 3, 220) * 0.6,
  // Un carril de ancho: por donde ruedan los coches está más pulido y oscuro.
  color: (u, v, h) => {
    const track = Math.exp(-(((Math.abs(u - 0.5) - 0.21) / 0.075) ** 2));
    const oil = Math.exp(-(((u - 0.5) / 0.09) ** 2)) * 0.05;
    return gray(clamp(0.6 + (h - 0.5) * 0.34 + (fbm(u * 4, v * 4, 4, { z: 9, period: 4 }) - 0.5) * 0.12 - track * 0.08 - oil, 0, 1));
  },
  rough: (u, v, h) => 0.86 + (h - 0.5) * 0.3 - Math.exp(-(((Math.abs(u - 0.5) - 0.21) / 0.075) ** 2)) * 0.14 + (fbm(u * 5, v * 5, 3, { z: 2, period: 5 }) - 0.5) * 0.12,
});
export const soil = () => surface('terreno', {
  size: 512, depth: 7,
  height: (u, v) => fbm(u * 12, v * 12, 6, { period: 12, gain: 0.62 }),
  color: (u, v, h) => gray(clamp(0.72 + (h - 0.5) * 0.9 + (fbm(u * 4, v * 4, 3, { z: 6, period: 4 }) - 0.5) * 0.24, 0, 1)),
});
export const waves = () => surface('oleaje', { size: 256, depth: 9, height: (u, v) => fbm(u * 5, v * 9, 5, { gain: 0.5, period: 0 }) * Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 9) + 0.5 * (1 - Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 9)) });
export const rockSkin = () => surface('roca-seca', {
  size: 512, depth: 9,
  height: (u, v) => ridge(u * 5, v * 11, 4) * 0.6 + fbm(u * 26, v * 34, 3) * 0.4,
  color: (_, v, h) => blendTone(tone('#6b4a38'), tone('#e2b892'), clamp(h * 0.8 + (noise(0.5, v * 13) - 0.5) * 0.7, 0, 1)),
});
const bark = () => surface('corteza', { size: 256, depth: 8, height: (u, v) => fbm(u * 22, v * 6, 4), color: (_, __, h) => blendTone(tone('#4a3a2c'), tone('#a08a70'), h) });

/** Fachada con ventanas: `lights` son las que se quedan encendidas de noche. */
export function facade(name: string, wall: string, glass: string, band: boolean): { map: Texture; lights: Texture; shine: Texture } {
  const [n, cells] = [256, 8];
  const [map, lights, shine] = [0, 1, 2].map(() => new Uint8Array(n * n * 4)) as [Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>];
  const [stone0, pane0] = [tone(wall), tone(glass)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const [u, v] = [(x / n) * cells, (y / n) * cells];
    const [i, j, a, b] = [Math.floor(u), Math.floor(v), u % 1, v % 1];
    const pane = b > 0.3 && b < 0.86 && (band ? a > 0.03 : a > 0.2 && a < 0.8);
    const r = noise(i * 7 + 0, j * 5 + 0, name.length);
    const dirt = 0.88 + fbm(x / 18, y / 40, 3) * 0.24;
    const curtain = pane && r > 0.6 && b > 0.86 - (r - 0.55) * 0.9;
    const c = pane ? (curtain ? tone('#b8b0a0') : blendTone(pane0, [1, 1, 1], (1 - b) * 0.12)) : stone0;
    const k = (y * n + x) * 4;
    map.set([...c.map((t) => clamp(t * (pane ? 1 : dirt), 0, 1) * 255), 255], k);
    const warm = r > 0.52 && pane ? (0.45 + r * 0.55) * (0.6 + b * 0.5) : 0;
    const cold = noise(i * 3, j * 11, 5) > 0.7;
    lights.set([warm * 255, warm * (cold ? 214 : 178), warm * (cold ? 170 : 96), 255], k);
    shine.set([255, pane ? 30 : 225, pane ? 60 : 0, 255], k);
  }
  return { map: data(map, n, n, true), lights: data(lights, n, n, true), shine: data(shine, n, n) };
}

// Vegetación: ramas dibujadas sobre láminas cruzadas
type Pen = CanvasRenderingContext2D;
const ink = new Color();
const shade = (light: number, hue: number, sat: number) => ink.setHSL(hue / 360, sat / 100, light / 100, SRGBColorSpace).getStyle();
const rnd = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};
const strokes = (ctx: Pen, seed: number, count: number, draw: (r: () => number, i: number) => void) => {
  const r = rnd(seed);
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) draw(r, i);
};
const line = (ctx: Pen, x0: number, y0: number, mx: number, my: number, x1: number, y1: number, width: number, color: string) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(mx, my, x1, y1);
  ctx.stroke();
};
const branch = (name: string, needle: (r: () => number) => string) => print(name, 256, 256, (ctx) => {
  const twig = (x0: number, y0: number, x1: number, y1: number, r: () => number) => {
    line(ctx, x0, y0, (x0 + x1) / 2, (y0 + y1) / 2, x1, y1, 3, '#3a2c1e');
    for (let i = 0; i < 46; i++) {
      const t = i / 46;
      const [x, y] = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
      const a = Math.atan2(y1 - y0, x1 - x0) + (i % 2 ? 1 : -1) * (0.7 + r() * 0.5);
      const l = 15 + r() * 10;
      line(ctx, x, y, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 2.2, needle(r));
    }
  };
  strokes(ctx, 5, 17, (r, i) => {
    const t = i / 17;
    const side = i % 2 ? 1 : -1;
    twig(128, 250 - t * 210, 128 + side * (104 - t * 78), 205 - t * 205 + r() * 14, r);
  });
  twig(128, 254, 128, 14, rnd(3));
});
const clump = (name: string, hue: number, spread: number, sat: number) => print(name, 256, 256, (ctx) => strokes(ctx, 31, 900, (r) => {
  const [a, d] = [r() * Math.PI * 2, Math.sqrt(r()) * 104];
  const [x, y] = [128 + Math.cos(a) * d * 1.1, 146 + Math.sin(a) * d * 0.95];
  ctx.fillStyle = shade(18 + r() * 26 + (146 - y) * 0.09, hue + r() * spread, sat);
  ctx.beginPath();
  ctx.ellipse(x, y, 4 + r() * 6, 2.4 + r() * 3, r() * 3, 0, Math.PI * 2);
  ctx.fill();
}));
const LEAVES = {
  palm: () => print('hoja-palmera', 128, 512, (ctx) => {
    strokes(ctx, 11, 150, (r, i) => {
      const t = i / 150;
      const side = i % 2 ? 1 : -1;
      const reach = 58 * Math.sin(Math.min(1, t * 1.25 + 0.1) * Math.PI * 0.86) + 5;
      const y = 508 - t * 470;
      line(ctx, 64, y, 64 + side * reach * 0.6, y - 26, 64 + side * reach, y - 18 + r() * 34, 4.4, shade(30 + r() * 20, 72 + r() * 18, 34));
    });
    line(ctx, 64, 512, 64, 260, 64, 34, 6, '#8a8450');
  }),
  pine: () => branch('rama-pino', (r) => shade(17 + r() * 17, 96 + r() * 26, 27)),
  frost: () => branch('rama-nevada', (r) => (r() < 0.62 ? shade(78 + r() * 20, 208, 22) : shade(26 + r() * 14, 130, 14))),
  grass: () => print('hierba', 256, 128, (ctx) => strokes(ctx, 21, 170, (r) => {
    const x = 20 + r() * 216;
    const tall = 40 + r() * 82;
    line(ctx, x, 130, x + (r() - 0.5) * 12, 128 - tall * 0.6, x + (r() - 0.5) * 64, 128 - tall, 1.6 + r() * 1.6, shade(52 + r() * 32, 46 + r() * 12, 26));
  })),
  bush: () => clump('mata', 78, 24, 24),
  autumn: () => clump('mata-otono', 18, 26, 62),
} as const;
export type Leaf = keyof typeof LEAVES;

/** Hojas: se recortan por la transparencia y reciben la luz igual por las dos caras. */
export function foliage(kind: Leaf) {
  const material = new MeshStandardMaterial({ map: LEAVES[kind](), alphaTest: 0.38, alphaToCoverage: true, side: DoubleSide, roughness: 0.9, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(/#include <normal_fragment_begin>/, ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
  };
  return material;
}
export const wood = () => new MeshStandardMaterial({ map: bark().map, normalMap: bark().normalMap, roughness: 1, vertexColors: true });

/** Lámina de hojas; `origin` es el centro de la copa, para que la luz la bañe como a un volumen. */
function leaf(width: number, height: number, turn: Triple, at: Triple, origin: Triple, droop = 0, color = '#ffffff'): Piece {
  const sheet = new PlaneGeometry(width, height, 1, droop ? 5 : 1).translate(0, height / 2, 0);
  const spots = sheet.getAttribute('position');
  for (let i = 0; i < spots.count; i++) {
    const t = spots.getY(i) / height;
    spots.setXYZ(i, spots.getX(i), spots.getY(i) * (1 - droop * t * 0.18), -droop * t * t * height * 0.62);
  }
  sheet.rotateX(turn[0]).rotateY(turn[1]);
  const made = piece(sheet, { at, color }, true);
  const [place, normals] = [made.getAttribute('position'), new Float32Array(made.getAttribute('position').count * 3)];
  for (let i = 0; i < place.count; i++) {
    const [x, y, z] = [place.getX(i) - origin[0], (place.getY(i) - origin[1]) * 0.6 + 0.9, place.getZ(i) - origin[2]];
    const size = Math.hypot(x, y, z) || 1;
    normals.set([x / size, y / size, z / size], i * 3);
  }
  made.setAttribute('normal', new BufferAttribute(normals, 3));
  return made;
}

export function palmTree() {
  const top: Triple = [0.9, 7.4, 0];
  const r = rnd(7);
  return {
    trunk: [cable([[0, -0.4, 0], [0.12, 2.2, 0], [0.42, 4.9, 0], top], 0.17), rod(0.2, 0.34, 0.9, { at: [0.01, 0.2, 0] }, 12), ...Array.from({ length: 5 }, (_, i) => rod(0.23, 0.19, 0.14, { at: [0.9 - i * 0.02, 7.35 - i * 0.13, 0] }, 10))],
    leaves: Array.from({ length: 30 }, (_, i) => {
      const old = i / 30;
      return leaf(1.15, 3.5 + r() * 0.5, [-0.35 - old * 1.5, i * 2.399, 0], top, [0.9, 6.6, 0], 0.62 + old * 0.35, old > 0.86 ? '#d9b98a' : '#ffffff');
    }),
  };
}
export function pineTree(snow: boolean) {
  const r = rnd(snow ? 17 : 13);
  const leaves: Piece[] = [];
  for (let k = 0; k < 19; k++) {
    const t = k / 19;
    const y = 1.3 + t * 7.8 + r() * 0.2;
    const reach = (1 - t) ** 0.85 * (2.1 + r() * 0.7) + 0.35;
    const count = Math.round(8 - t * 3);
    for (let i = 0; i < count; i++) leaves.push(leaf(reach * 1.05, reach * (0.85 + r() * 0.3), [-1.72 + t * 0.55 + r() * 0.2, i * ((Math.PI * 2) / count) + k * 1.3, 0], [0, y + r() * 0.3, 0], [0, y - 0.8, 0], 0.42, snow && (i + k) % 5 < 3 ? '#ffffff' : '#d8d8d8'));
  }
  leaves.push(leaf(0.7, 1.4, [0, 0, 0], [0, 8.7, 0], [0, 8, 0]), leaf(0.7, 1.4, [0, Math.PI / 2, 0], [0, 8.7, 0], [0, 8, 0]));
  return { trunk: [turned([[0.24, -0.4], [0.2, 1.4], [0.07, 9]], {}, 9)], leaves };
}
/** Árbol de hoja ancha: ramas y copa redonda. El color de las hojas lo pone quien lo coloca. */
export function broadTree() {
  const r = rnd(29);
  const crown: Triple = [0.1, 4.6, 0];
  const limbs = Array.from({ length: 6 }, (_, i) => {
    const a = i * 1.05 + r();
    return cable([[0.05, 1.7 + i * 0.2, 0], [Math.cos(a) * 0.7, 2.9 + i * 0.2, Math.sin(a) * 0.7], [Math.cos(a) * 1.5, 4 + r(), Math.sin(a) * 1.5]], 0.06);
  });
  return {
    trunk: [cable([[0, -0.4, 0], [0.06, 1.5, 0.03], [0.02, 3.2, -0.04], [0.1, 5, 0]], 0.17), ...limbs],
    leaves: Array.from({ length: 34 }, (_, i) => {
      const [a, up] = [i * 2.399, 1 - (2 * (i + 0.5)) / 34];
      const wide = Math.sqrt(1 - up * up);
      const size = 1.7 + r() * 0.8;
      return leaf(size, size, [r() * 1.2 - 0.6, a + r(), 0], [crown[0] + Math.cos(a) * wide * 1.75, crown[1] + up * 1.5 - size / 2, crown[2] + Math.sin(a) * wide * 1.75], crown, 0, up < -0.3 ? '#a8a8a8' : '#ffffff');
    }),
  };
}
export const tuft = (kind: 'grass' | 'bush') => Array.from({ length: 3 }, (_, i) => (kind === 'grass' ? leaf(1.5, 0.7, [0, (i * Math.PI) / 3, 0], [0, -0.04, 0], [0, -0.6, 0]) : leaf(2.4, 2.2, [0, (i * Math.PI) / 3 + 0.4, 0], [0, -0.5, 0], [0, 0, 0])));

/** Saguaro con costillas. */
export function saguaro(): Piece[] {
  const limb = (path: readonly Triple[], radius: number) => cable(path, radius);
  return [limb([[0, -0.3, 0], [0, 1.6, 0], [0.03, 3.4, 0], [0, 4.9, 0]], 0.3), stone(0.3, 0.02, 2, 3, { at: [0, 4.9, 0] }),
    limb([[0, 1.9, 0], [0.7, 1.95, 0], [1.0, 2.4, 0], [1.03, 3.6, 0]], 0.19), stone(0.19, 0.02, 3, 2, { at: [1.03, 3.6, 0] }),
    limb([[0, 2.5, 0], [-0.55, 2.5, 0.1], [-0.84, 2.9, 0.12], [-0.86, 3.9, 0.12]], 0.17), stone(0.17, 0.02, 3, 2, { at: [-0.86, 3.9, 0.12] })];
}
/** Mesa de arenisca: estratos y talud. */
export function butte(): Piece[] {
  const steps = [[17, -2], [13.5, 2], [11, 5], [9.6, 6.4], [9.3, 10], [8.7, 10.3], [8.6, 13.6], [8.1, 13.9], [7.9, 17], [7.2, 17.7], [0, 18.2]] as const;
  const made = turned(steps, {}, 40);
  const spots = made.getAttribute('position');
  for (let i = 0; i < spots.count; i++) {
    const [x, y, z] = [spots.getX(i), spots.getY(i), spots.getZ(i)];
    const a = Math.atan2(z, x);
    const k = 1 + (ridge(Math.cos(a) * 2.2 + 5, Math.sin(a) * 2.2 + 5, 3, y * 0.05) - 0.45) * 0.5;
    spots.setXYZ(i, x * k * 1.3, y, z * k);
  }
  made.computeVertexNormals();
  return [made];
}
export const boulders = (): Piece[] => [stone(1.3, 0.34, 4, 3, { at: [0, 0.5, 0], scale: [1.25, 0.8, 1] }), stone(0.7, 0.3, 9, 3, { at: [1.7, 0.2, 0.5] }), stone(0.42, 0.3, 6, 2, { at: [-1.4, 0.12, 0.9] })];
export const cottage = () => ({
  walls: [slab(6.4, 3, 5.2, 0.04, { at: [0, 1.4, 0] }), ...Array.from({ length: 9 }, (_, i) => rod(0.17, 0.17, 6.7, { at: [0, 0.2 + i * 0.33, 2.6], turn: [0, 0, Math.PI / 2] }, 10))],
  roof: [-1, 1].map((k) => slab(4.4, 0.24, 6.6, 0.05, { at: [k * 1.75, 4.05, 0], turn: [0, 0, -k * 0.62] })),
  windows: [-1.7, 1.7].map((x) => slab(1.05, 1.05, 0.2, 0.02, { at: [x, 1.7, 2.75] })),
});
