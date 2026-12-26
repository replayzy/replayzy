import { angleDelta, between, clamp, damp } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';
import { LAPS, MAX_SPEED } from './sim';
import type { Track } from './tracks';

export interface Driver {
  name: string;
  car: string;
  /** Avance en unidades desde la salida, y desvío del centro de la pista. */
  s: number;
  side: number;
  aim: number;
  speed: number;
  /** Ritmo propio, alrededor del del circuito. */
  skill: number;
  x: number;
  y: number;
  heading: number;
  spin: number;
  item: number;
  finished: number | null;
}

const GRID: [string, string][] = [['Tuerka', 'rayo'], ['Doña Bujía', 'abuelo'], ['Cromo', 'muro'], ['Flequi', 'mini'], ['Nitro Nieves', 'cometa']];

/** Punto de la pista a `s` unidades de la salida y `side` del centro. */
export function pointAt(track: Track, s: number, side: number) {
  const { line, length } = track;
  const place = (((s % length) + length) % length) / length * line.length;
  const i = Math.floor(place) % line.length;
  const [a, b, c] = [line[i]!, line[(i + 1) % line.length]!, line[(i + 2) % line.length]!];
  const t = place - Math.floor(place);
  const first = Math.atan2(b.y - a.y, b.x - a.x);
  const heading = first + angleDelta(first, Math.atan2(c.y - b.y, c.x - b.x)) * t;
  return { x: a.x + (b.x - a.x) * t - Math.sin(heading) * side, y: a.y + (b.y - a.y) * t + Math.cos(heading) * side, heading };
}

export function makeDrivers(track: Track, rng: Rng): Driver[] {
  return GRID.map(([name, car], i) => {
    const row = i + 1;
    const side = (row % 2 ? 1 : -1) * track.width * 0.2;
    const s = 330 - row * 62;
    return { name, car, s, side, aim: side, speed: 0, skill: track.pace * (1.035 - i * 0.026 + between(rng, -0.008, 0.008)), ...pointAt(track, s, side), spin: 0, item: between(rng, 8, 18), finished: null };
  });
}

/** Cuánto gira la pista un poco más adelante. */
function bend(track: Track, s: number) {
  const near = pointAt(track, s + 40, 0).heading;
  return Math.abs(angleDelta(near, pointAt(track, s + 230, 0).heading));
}

/** Mueve a un rival: frena en las curvas, busca hueco y no se despega demasiado de quien juega. */
export function drive(driver: Driver, track: Track, others: { s: number; side: number }[], leadS: number, dt: number, rng: Rng) {
  if (driver.spin > 0) {
    driver.spin = Math.max(0, driver.spin - dt);
    driver.speed = damp(driver.speed, 60, 3, dt);
  } else {
    const gap = driver.s - leadS;
    const rubber = clamp(1 - gap / 9000, 0.93, 1.07);
    const goal = MAX_SPEED * driver.skill * rubber * clamp(1.02 - bend(track, driver.s) * 0.16, 0.72, 1.02);
    driver.speed = driver.speed < goal ? Math.min(goal, driver.speed + 250 * dt) : damp(driver.speed, goal, 2.4, dt);
  }
  const room = track.width / 2 - 24;
  if (rng() < dt * 0.35) driver.aim = between(rng, -room, room) * 0.8;
  for (const other of others) {
    const ahead = other.s - driver.s;
    if (ahead > 0 && ahead < 120 && Math.abs(other.side - driver.side) < 34) driver.aim = clamp(other.side + (other.side > 0 ? -58 : 58), -room, room);
  }
  driver.side = damp(driver.side, driver.aim, 1.3, dt);
  driver.s += driver.speed * dt;
  Object.assign(driver, pointAt(track, driver.s, driver.side));
}

export const raceLength = (track: Track) => track.length * LAPS;
