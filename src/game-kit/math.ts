export const TAU = Math.PI * 2;

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
/** Acercamiento suave independiente de los fps. `rate`: más alto, más rápido. */
export const damp = (from: number, to: number, rate: number, dt: number) => lerp(from, to, 1 - Math.exp(-rate * dt));
export const distance = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);
/** Diferencia de ángulos con signo, entre -PI y PI. */
export const angleDelta = (from: number, to: number) => {
  const delta = (to - from) % TAU;
  return delta > Math.PI ? delta - TAU : delta < -Math.PI ? delta + TAU : delta;
};

export type Rng = () => number;

/** Azar reproducible: la misma semilla da siempre la misma secuencia. */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const randomSeed = () => Math.floor(Math.random() * 2 ** 31);
export const between = (rng: Rng, min: number, max: number) => min + rng() * (max - min);
export const pick = <T,>(rng: Rng, items: readonly [T, ...T[]] | readonly T[]): T =>
  items[Math.floor(rng() * items.length)] as T;
