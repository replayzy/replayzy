import { clamp, createRng } from '@/game-kit/math';
import { noise } from '@/game-kit/studio';

const SIDE = 320;
/** Un pegote de nata con volumen: se suma como gotas que se funden y se ilumina por su relieve. */
function splat(seed: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIDE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const rng = createRng(seed * 977 + 5);
  const drops: [number, number, number][] = [[0, -0.12, 0.3]];
  for (let i = 0; i < 9; i++) { const [a, far] = [rng() * 6.28, 0.16 + rng() * 0.2]; drops.push([Math.cos(a) * far, Math.sin(a) * far * 0.8 - 0.12, 0.1 + rng() * 0.13]); }
  // Lo que salpica alrededor.
  for (let i = 0; i < 16; i++) { const [a, far] = [rng() * 6.28, 0.5 + rng() * 0.4]; drops.push([Math.cos(a) * far, Math.sin(a) * far * 0.85 - 0.1, 0.018 + rng() ** 2 * 0.055]); }
  const runs = Array.from({ length: 4 }, (_, i) => ({ x: -0.3 + i * 0.19 + rng() * 0.07, long: 0.24 + rng() * 0.5, wide: 0.03 + rng() * 0.022 }));
  const high = new Float32Array(SIDE * SIDE);
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
    const [u, v] = [(i / SIDE) * 2 - 1, (j / SIDE) * 2 - 1];
    const x = u + (noise(u * 5 + 20, v * 5 + 20, seed) - 0.5) * 0.12;
    const y = v + (noise(u * 5 + 50, v * 5 + 50, seed) - 0.5) * 0.12;
    let sum = 0;
    for (const [cx, cy, r] of drops) sum += Math.exp((-((x - cx) ** 2 + (y - cy) ** 2) / (r * r)) * 1.4);
    for (const { x: cx, long, wide } of runs) {
      const t = clamp(y / long, 0, 1);
      const w = wide * (1.25 - t * 0.6 + Math.max(0, t - 0.8) * 2.4);
      sum += Math.exp((-((x - cx) ** 2 + (Math.max(0, y - long, -y) * 1.1) ** 2) / (w * w)) * 1.4);
    }
    high[j * SIDE + i] = Math.sqrt(Math.max(0, Math.min(sum, 1.6) - 0.26)) + (noise(u * 9, v * 9, seed + 3) - 0.5) * 0.16;
  }
  const image = ctx.createImageData(SIDE, SIDE);
  const at = (i: number, j: number) => high[clamp(j, 0, SIDE - 1) * SIDE + clamp(i, 0, SIDE - 1)]!;
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
    const [dx, dy] = [(at(i + 2, j) - at(i - 2, j)) * 5.5, (at(i, j + 2) - at(i, j - 2)) * 5.5];
    const long = Math.hypot(dx, dy, 1);
    const [nx, ny, nz] = [-dx / long, -dy / long, 1 / long];
    const light = clamp(nx * -0.45 + ny * -0.62 + nz * 0.64, 0, 1);
    const shine = clamp(nx * -0.26 + ny * -0.36 + nz * 0.9, 0, 1) ** 40 * 0.16;
    const k = (j * SIDE + i) * 4;
    const tone = 0.52 + light * 0.46 + shine;
    image.data.set([Math.min(255, 246 * tone), Math.min(255, 238 * tone), Math.min(255, 222 * tone + 6), clamp((at(i, j) - 0.12) * 7, 0, 1) * 255], k);
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
const made = new Map<number, HTMLCanvasElement>();
/** Deja hechos los pegotes antes de jugar: calcularlos en pleno tartazo daría un tirón. */
export const prepare = (seeds: readonly number[]) => seeds.forEach((seed) => made.has(seed) || made.set(seed, splat(seed)));
/** Pinta un pegote centrado en (x, y); `slip` lo estira hacia abajo según resbala. */
export function smear(ctx: CanvasRenderingContext2D, seed: number, x: number, y: number, size: number, slip: number) {
  prepare([seed]);
  ctx.drawImage(made.get(seed)!, x - size, y - size, size * 2, size * 2 * (1 + slip));
}
