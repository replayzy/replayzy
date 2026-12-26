import { clamp, damp } from '@/game-kit/math';
import type { Track } from './tracks';

export const LAPS = 3;
export const MAX_SPEED = 430;
const ACCELERATION = 300;
const TURN_RATE = 3;
const OFFROAD_SPEED = 170;
/** Deslizamiento lateral a partir del cual se considera derrape. */
export const DRIFT_SLIP = 75;
const FULL_CHARGE = 1.1;

export type RaceEvent =
  | { type: 'boost'; power: number }
  | { type: 'lap'; lap: number; time: number }
  | { type: 'reset' }
  | { type: 'finish'; time: number };

export interface CarState {
  x: number;
  y: number;
  heading: number;
  vx: number;
  vy: number;
  /** Segundos que quedan dando vueltas sin control. */
  spin: number;
  /** Índice del punto de la pista más cercano y avance total en puntos. */
  index: number;
  progress: number;
  charge: number;
  boost: number;
  drifting: boolean;
  offroad: boolean;
  lapStart: number;
  laps: number[];
  time: number;
  done: boolean;
}

/** Lo que cambian las mejoras del garaje. 1 = de serie. */
export interface Tune { speed: number; accel: number; turbo: number; grip: number }
const STOCK: Tune = { speed: 1, accel: 1, turbo: 1, grip: 1 };

export class RaceSim {
  readonly state: CarState;
  readonly events: RaceEvent[] = [];
  readonly track: Track;

  private readonly tune: Tune;

  constructor(track: Track, tune = STOCK) {
    this.track = track;
    this.tune = tune;
    const [start, next] = [track.line[0]!, track.line[1]!];
    this.state = {
      x: start.x, y: start.y, heading: Math.atan2(next.y - start.y, next.x - start.x), vx: 0, vy: 0, spin: 0,
      index: 0, progress: 0, charge: 0, boost: 0, drifting: false, offroad: false, lapStart: 0, laps: [], time: 0, done: false,
    };
  }

  /** `steer`: de -1 (izquierda) a 1 (derecha). El motor siempre empuja. */
  update(dt: number, steer: number, brake: boolean) {
    const s = this.state;
    if (s.done) return;
    s.time += dt;
    const { tune } = this;
    if (s.spin > 0) {
      s.spin = Math.max(0, s.spin - dt);
      steer = 0;
      brake = true;
      s.charge = s.boost = 0;
    }

    const cos = Math.cos(s.heading);
    const sin = Math.sin(s.heading);
    let forward = s.vx * cos + s.vy * sin;
    let side = -s.vx * sin + s.vy * cos;

    const limit = (s.offroad ? OFFROAD_SPEED * tune.grip : MAX_SPEED * tune.speed) * (s.boost > 0 ? 1.32 : 1);
    if (brake) forward = Math.max(60, forward - 520 * dt);
    else if (forward < limit) forward = Math.min(limit, forward + ACCELERATION * tune.accel * (s.boost > 0 ? 2.4 : 1) * dt);
    else forward = damp(forward, limit, s.offroad ? 5 : 1.6, dt);

    // Al girar a fondo las ruedas pierden agarre: de ahí sale el derrape.
    const grip = 5.5 - Math.min(1, Math.abs(steer)) * 3;
    side = damp(side, 0, grip, dt);
    s.vx = forward * cos - side * sin;
    s.vy = forward * sin + side * cos;
    s.heading += steer * TURN_RATE * (0.7 + tune.grip * 0.3) * clamp(forward / 220, 0, 1) * (brake ? 1.35 : 1) * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    this.chargeBoost(dt, side);
    this.followTrack();
  }

  /** Turbo de una caja o de una banda del suelo. */
  push(seconds: number) {
    this.state.boost = Math.max(this.state.boost, seconds * this.tune.turbo);
  }

  /** Trompo por un cohete o una mancha de aceite. */
  hit() {
    const s = this.state;
    if (s.spin > 0) return;
    s.spin = 0.9;
    s.vx *= 0.45;
    s.vy *= 0.45;
  }

  private chargeBoost(dt: number, side: number) {
    const s = this.state;
    s.boost = Math.max(0, s.boost - dt);
    s.drifting = Math.abs(side) > DRIFT_SLIP && !s.offroad;
    if (s.drifting) {
      s.charge = Math.min(1, s.charge + (dt / FULL_CHARGE) * clamp(Math.abs(side) / 160, 0.5, 1.4));
    } else if (s.charge > 0) {
      if (s.charge > 0.3 && !s.offroad) {
        s.boost = Math.max(s.boost, (0.35 + s.charge * 0.85) * this.tune.turbo);
        this.events.push({ type: 'boost', power: s.charge });
      }
      s.charge = 0;
    }
  }

  private followTrack() {
    const s = this.state;
    const { line, width } = this.track;
    const total = line.length;
    // Solo se buscan puntos cercanos al anterior: así no se puede atajar.
    let best = Infinity;
    let step = 0;
    for (let offset = -6; offset <= 8; offset++) {
      const point = line[(s.index + offset + total) % total]!;
      const d = Math.hypot(point.x - s.x, point.y - s.y);
      if (d < best) {
        best = d;
        step = offset;
      }
    }
    s.index = (s.index + step + total) % total;
    s.progress += step;
    s.offroad = best > width / 2 + 4;
    if (best > width * 1.5) this.reset();

    if (s.progress >= (s.laps.length + 1) * total) {
      const lapTime = s.time - s.lapStart;
      s.laps.push(lapTime);
      s.lapStart = s.time;
      if (s.laps.length === LAPS) {
        s.done = true;
        this.events.push({ type: 'finish', time: s.time });
      } else {
        this.events.push({ type: 'lap', lap: s.laps.length, time: lapTime });
      }
    }
  }

  private reset() {
    const s = this.state;
    const { line } = this.track;
    const point = line[s.index]!;
    const next = line[(s.index + 1) % line.length]!;
    s.x = point.x;
    s.y = point.y;
    s.heading = Math.atan2(next.y - point.y, next.x - point.x);
    s.vx = s.vy = s.charge = s.boost = s.spin = 0;
    s.offroad = false;
    this.events.push({ type: 'reset' });
  }
}
