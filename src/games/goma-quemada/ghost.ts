import { angleDelta, lerp } from '@/game-kit/math';
import type { CarState } from './sim';

/** Mejor carrera guardada: [x, y, rumbo×100] cada `INTERVAL` segundos. */
export interface Ghost {
  time: number;
  samples: number[];
}

const INTERVAL = 0.125;
const MAX_SAMPLES = 3 * 8 * 180; // tres minutos

export class GhostRecorder {
  readonly samples: number[] = [];

  record(car: CarState) {
    const index = this.samples.length / 3;
    if (car.time < index * INTERVAL || this.samples.length >= MAX_SAMPLES) return;
    this.samples.push(Math.round(car.x), Math.round(car.y), Math.round(car.heading * 100));
  }
}

export function ghostAt(ghost: Ghost, time: number) {
  const count = ghost.samples.length / 3;
  const exact = Math.min(time / INTERVAL, count - 1);
  const i = Math.floor(exact);
  const t = exact - i;
  const get = (index: number, field: number) => ghost.samples[Math.min(index, count - 1) * 3 + field]!;
  const heading = get(i, 2) / 100;
  return {
    x: lerp(get(i, 0), get(i + 1, 0), t),
    y: lerp(get(i, 1), get(i + 1, 1), t),
    heading: heading + angleDelta(heading, get(i + 1, 2) / 100) * t,
  };
}

/** Lee los fantasmas guardados descartando lo que no tenga la forma correcta. */
export function readGhosts(raw: unknown): Record<string, Ghost> {
  const ghosts: Record<string, Ghost> = {};
  if (typeof raw !== 'object' || raw === null) return ghosts;
  for (const [track, value] of Object.entries(raw)) {
    const ghost = value as Partial<Ghost> | null;
    const { time, samples } = ghost ?? {};
    const valid = typeof time === 'number' && Array.isArray(samples) && samples.length >= 6
      && samples.length % 3 === 0 && samples.length <= MAX_SAMPLES && samples.every((n) => Number.isFinite(n));
    if (valid) ghosts[track] = { time, samples };
  }
  return ghosts;
}
