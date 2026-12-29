import { lerp } from '@/game-kit/math';
import { pulse, smooth, waver } from '@/game-kit/studio';

/** La vuelta entera de una pirueta: primero carga al revés, luego acelera y al final frena buscando el suelo. */
export const whirl = (t: number) => lerp(t, smooth(t), 0.7) - 0.035 * pulse(t, 0, 0.07, 0.2);
/** Giros enlazados de quien baja a su aire: unos más largos, otros más cerrados. */
export const linked = (time: number, seed: number) => {
  const phase = time * 1.55 + seed * 1.7 + waver(time * 0.33, seed) * 1.1;
  return Math.sin(phase + 0.3 * Math.sin(phase * 2)) * (0.85 + waver(time * 0.4, seed + 9) * 0.3);
};
