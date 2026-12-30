import { clamp, lerp } from '@/game-kit/math';
import type { Triple } from './model';
import { smooth } from './motion';

export interface Step { feet: [Triple, Triple]; soles: [Triple, Triple]; /** Cuánto sube o baja la cadera. */ sink: number; /** Giro de cadera y hombros, de -1 a 1. */ twist: number; /** Hacia qué pie cae el peso. */ sway: number }
/**
 * Pasos de una persona, andando o corriendo: el pie apoyado se queda clavado, empuja con la punta,
 * recoge el talón y vuelve a buscar el suelo. `speed` va en metros por segundo.
 */
export class Gait {
  phase = 0;
  /** Avanza y devuelve la postura de las piernas. `run` va de 0 (andar) a 1 (correr); `wide` separa los pies. */
  step(speed: number, dt: number, run = clamp((speed - 1.8) / 1.6, 0, 1), wide = 0.09): Step {
    const go = clamp(speed / 0.9, 0, 1);
    const long = lerp(0.34, 0.6, clamp(speed / 4, 0, 1)) * go;
    const held = lerp(0.62, 0.4, run);
    // Mientras pisa, el pie va hacia atrás justo a la velocidad del suelo.
    const beat = go > 0 ? Math.min(speed / Math.max(0.2, long / held), lerp(1.3, 2.5, run)) : 0;
    this.phase = (this.phase + beat * dt) % 1;
    const legs = [0, 1].map((i): [Triple, Triple] => {
      const at = (this.phase + i * 0.5) % 1;
      const x = (i ? 1 : -1) * lerp(wide, wide * 0.7, run);
      if (at < held) {
        const t = at / held;
        const push = smooth((t - 0.62) / 0.38);
        return [[x, 0.036 + push * 0.075 * go, lerp(-long / 2, long / 2, t)], [-push * lerp(0.55, 0.8, run) * go + (1 - smooth(t * 5)) * 0.24 * go * (1 - run), 0, 0]];
      }
      const t = (at - held) / (1 - held);
      const back = Math.sin(Math.min(1, t * 1.5) * Math.PI) * lerp(0.1, 0.36, run);
      const knee = Math.sin(t * Math.PI) * lerp(0.05, 0.14, run);
      return [[x, 0.036 + (1 - smooth(t * 2.2)) * 0.075 * go + (back + knee) * go, lerp(long / 2, -long / 2, smooth(t)) + Math.sin(t * Math.PI) * 0.06 * run], [lerp(-lerp(0.55, 0.8, run), 0.24 * (1 - run), smooth(t)) * go - back * 1.7 * go, 0, 0]];
    });
    const turn = this.phase * Math.PI * 2;
    // Andando, la cadera está más alta a mitad del apoyo; corriendo, es donde más se hunde.
    const middle = Math.cos((this.phase - held / 2) * Math.PI * 4);
    return { feet: [legs[0]![0], legs[1]![0]], soles: [legs[0]![1], legs[1]![1]], sink: go * lerp(middle * 0.018 - 0.022, -middle * 0.042 - 0.045, run), twist: Math.cos(turn) * go, sway: -Math.cos((this.phase - held / 2) * Math.PI * 2) * go };
  }
}
