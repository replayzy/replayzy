import { lerp } from '../math';

/** Azar fijo para cada punto de la rejilla: la misma textura en todos los dispositivos. */
const hash = (x: number, y: number, z: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483629);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 1911520717);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const wrap = (n: number, period: number) => (period ? ((n % period) + period) % period : n);

/** Ruido suave de 0 a 1. Con `period` se repite sin costuras. */
export function noise(x: number, y: number, z = 0, period = 0): number {
  const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [fade(x - ix), fade(y - iy), fade(z - iz)];
  const [x0, x1, y0, y1] = [wrap(ix, period), wrap(ix + 1, period), wrap(iy, period), wrap(iy + 1, period)];
  const layer = (k: number) => lerp(lerp(hash(x0, y0, k), hash(x1, y0, k), u), lerp(hash(x0, y1, k), hash(x1, y1, k), u), v);
  return w === 0 ? layer(iz) : lerp(layer(iz), layer(iz + 1), w);
}

/** Varias capas de ruido, cada una más fina. De 0 a 1. */
export function fbm(x: number, y: number, octaves: number, { z = 0, period = 0, gain = 0.5 } = {}): number {
  let [sum, size, total, f] = [0, 1, 0, 1];
  for (let i = 0; i < octaves; i++) {
    sum += noise(x * f, y * f, z * f + i * 17, period * f) * size;
    total += size;
    size *= gain;
    f *= 2;
  }
  return sum / total;
}

/** Crestas afiladas, para montañas y roca. De 0 a 1. */
export function ridge(x: number, y: number, octaves: number, z = 0): number {
  let [sum, size, total, f] = [0, 1, 0, 1];
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(noise(x * f, y * f, z + i * 31) * 2 - 1);
    sum += n * n * size;
    total += size;
    size *= 0.48;
    f *= 2.07;
  }
  return sum / total;
}
