import { clamp, lerp } from '@/game-kit/math';
import { noise } from '@/game-kit/studio';
import type { Triple } from '@/game-kit/studio';

/** Sigue a su meta con peso: arranca tarde, se pasa un poco y se asienta. `pull` es la prisa y `calm` cuánto frena el vaivén. */
export class Spring {
  value: number;
  speed = 0;
  private readonly pull: number;
  private readonly calm: number;
  constructor(pull: number, calm: number, value = 0) {
    this.pull = pull;
    this.calm = calm;
    this.value = value;
  }
  to(goal: number, dt: number) {
    const steps = Math.ceil(dt * 120);
    for (let i = 0; i < steps; i++) {
      const h = dt / steps;
      this.speed += (this.pull * this.pull * (goal - this.value) - 2 * this.calm * this.pull * this.speed) * h;
      this.value += this.speed * h;
    }
    return this.value;
  }
  set(value: number) {
    this.value = value;
    this.speed = 0;
  }
}
/** Un punto con peso. */
export class Drag {
  private readonly axes: readonly [Spring, Spring, Spring];
  constructor(pull: number, calm: number) {
    this.axes = [new Spring(pull, calm), new Spring(pull, calm), new Spring(pull, calm)];
  }
  to(goal: Triple, dt: number): Triple {
    return [this.axes[0].to(goal[0], dt), this.axes[1].to(goal[1], dt), this.axes[2].to(goal[2], dt)];
  }
  set(goal: Triple) {
    this.axes.forEach((axis, i) => axis.set(goal[i]!));
  }
}

export const smooth = (t: number) => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };
/** Sube y baja una vez entre `from` y `to`, con el máximo en `top`. */
export const pulse = (t: number, from: number, top: number, to: number) => (t < top ? smooth((t - from) / (top - from)) : 1 - smooth((t - top) / (to - top)));
/** Ruido suave de -1 a 1: nunca se repite igual. */
export const waver = (time: number, seed: number) => noise(time, seed * 7.31 + 0.5) * 2 - 1;
/** La vuelta entera de una pirueta: primero carga al revés, luego acelera y al final frena buscando el suelo. */
export const whirl = (t: number) => lerp(t, smooth(t), 0.7) - 0.035 * pulse(t, 0, 0.07, 0.2);
/** Giros enlazados de quien baja a su aire: unos más largos, otros más cerrados. */
export const linked = (time: number, seed: number) => {
  const phase = time * 1.55 + seed * 1.7 + waver(time * 0.33, seed) * 1.1;
  return Math.sin(phase + 0.3 * Math.sin(phase * 2)) * (0.85 + waver(time * 0.4, seed + 9) * 0.3);
};
