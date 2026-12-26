import { between, clamp, damp, pick } from '@/game-kit';
import type { Rng } from '@/game-kit';

/** Metros de cada tramo de montaña. */
export const ZONE = 900;
export const zoneAt = (d: number) => Math.floor(Math.max(0, d) / ZONE);
/** Media anchura de la pista. Más allá hay nieve virgen, que frena. */
export const EDGE = 10;
const GRAVITY = 17;
export const LEAD = 40;
export const ROCKET = 3.2;
export const MAGNET = 9;
export const DOUBLE = 10;
const TRICK_TIME = 0.62;
export const TRICKS = ['Mortal', 'Giro 360', 'Helicóptero', 'Superhéroe'] as const;

export type ItemKind = 'tree' | 'rock' | 'log' | 'snowman' | 'skier' | 'ramp' | 'flake' | 'big' | 'magnet' | 'rocket' | 'helmet' | 'double';
const POWERS = ['magnet', 'rocket', 'helmet', 'double'] as const;
export type Power = (typeof POWERS)[number];
/** Medio ancho y altura con la que se choca. */
const SOLID: Partial<Record<ItemKind, { r: number; h: number }>> = {
  tree: { r: 0.75, h: 9 }, rock: { r: 1, h: 0.85 }, log: { r: 3.2, h: 0.7 }, skier: { r: 0.7, h: 1.7 },
};

export interface Item { kind: ItemKind; d: number; x: number; y: number; s: number; v: number; gone: boolean }
export interface Gate { d: number; x: number; half: number; state: 'ahead' | 'done' | 'missed' }
export type RunEvent =
  | { type: 'flake'; item: Item } | { type: 'power'; item: Item; kind: Power } | { type: 'smash'; item: Item; points: number }
  | { type: 'gate'; gate: Gate; points: number; clean: boolean } | { type: 'miss' }
  | { type: 'crash' | 'saved' | 'caught' | 'land' | 'jump' | 'ramp' } | { type: 'trick'; name: string; points: number } | { type: 'zone'; zone: number } | { type: 'near'; points: number };

/** Altura de la nieve: baja siempre, con lomas, y sube a los lados como un valle. */
export function ground(d: number, x: number) {
  const roll = Math.sin(d * 0.043) * 1.5 + Math.sin(d * 0.017 + 1) * 2.6;
  const side = Math.max(0, Math.abs(x) - EDGE + 1);
  return -d * 0.26 + roll + side ** 1.25 * 0.42 + Math.sin(d * 0.21 + x * 0.7) * 0.07;
}

/** La bajada entera sin dibujar nada: pista, saltos, piruetas y alud. */
export class Run {
  d = 0;
  x = 0;
  /** Altura sobre la nieve. */
  y = 0;
  vy = 0;
  speed = 9;
  angle = 0;
  steer = 0;
  stun = 0;
  safe = 0;
  trick: { kind: number; t: number } | null = null;
  private tricks = 0;
  /** Metros de ventaja sobre el alud. */
  lead = LEAD;
  combo = 0;
  points = 0;
  flakes = 0;
  helmet: boolean;
  magnet = 0;
  rocket = 0;
  double = 0;
  over = false;
  items: Item[] = [];
  gates: Gate[] = [];
  path: { d: number; x: number }[] = [{ d: 0, x: 0 }];
  events: RunEvent[] = [];
  readonly counts = { gates: 0, tricks: 0, smashes: 0, powers: 0, jumps: 0, air: 0 };
  private made = 26;
  private zone = 0;
  private powerIn = 2;
  private last = '';
  private readonly rng: Rng;
  private readonly up: Record<'magnet' | 'rocket' | 'double' | 'speed' | 'flakes', number>;

  constructor(rng: Rng, up: Partial<Run['up']> & { helmet?: number } = {}) {
    this.rng = rng;
    this.up = { magnet: 0, rocket: 0, double: 0, speed: 0, flakes: 0, ...up };
    this.helmet = (up.helmet ?? 0) > 0 && rng() < up.helmet! * 0.25;
    this.grow();
  }

  /** Velocidad a la que baja la montaña en este punto. */
  get pace() {
    return 14.5 + Math.min(16, this.d / 240);
  }
  get score() {
    return Math.floor(this.d / 10) + this.points;
  }
  get multiplier() {
    return (1 + Math.min(4, Math.floor(this.combo / 4))) * (this.double > 0 ? 2 : 1);
  }
  magnetTime() {
    return MAGNET + this.up.magnet * 1.6;
  }
  rocketTime() {
    return ROCKET + this.up.rocket * 0.6;
  }
  doubleTime() {
    return DOUBLE + this.up.double * 2;
  }

  private add(kind: ItemKind, d: number, x: number, extra: Partial<Item> = {}) {
    this.items.push({ kind, d, x, y: 0, s: 1, v: 0, gone: false, ...extra });
  }
  private flakeLine(from: number, to: number, x0: number, x1: number, arc = 0) {
    const n = Math.round((to - from) / 3.2);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      this.add('flake', from + (to - from) * t, x0 + (x1 - x0) * (t * t * (3 - 2 * t)), { y: Math.sin(t * Math.PI) * arc });
    }
  }

  /** Añade tramos hasta ver bien lejos. Siempre queda un camino libre. */
  private grow() {
    while (this.made < this.d + 210) {
      const { rng } = this;
      const start = this.made;
      const hard = clamp(start / 3500, 0, 1);
      const x0 = this.path.at(-1)!.x;
      const bag = start < 90 ? ['gates'] : ['gates', 'gates', 'forest', 'forest', 'ramp', 'ramp', 'flakes', 'logs', ...(start > 500 ? ['skiers', 'rocks'] : ['snowmen'])].filter((name) => name !== this.last || name === 'gates');
      const what = pick(rng, bag);
      this.last = what;
      let end = start + 60;
      if (what === 'gates') {
        const n = 3 + Math.floor(rng() * 2);
        const gap = 21 + this.pace * 0.35;
        let x = x0;
        for (let i = 0; i < n; i++) {
          const d = start + 8 + i * gap;
          x = clamp(x + between(rng, 3.4, 6.2) * (x > 4.5 ? -1 : x < -4.5 ? 1 : i % 2 ? -1 : 1), -7.2, 7.2);
          this.gates.push({ d, x, half: 2.5 - hard * 0.7, state: 'ahead' });
          this.path.push({ d, x });
          if (rng() < 0.45) this.flakeLine(d - 5, d + 5, x, x);
        }
        end = start + 8 + n * gap;
        this.scatter('tree', start, end, 6 + Math.round(hard * 7), 3.4);
      } else if (what === 'forest') {
        const x = between(rng, -6, 6);
        end = start + 72;
        this.path.push({ d: start + 36, x }, { d: end - 6, x: between(rng, -5, 5) });
        this.scatter('tree', start, end, 17 + Math.round(hard * 13), 2.6);
        this.flakeLine(start + 12, start + 34, x0 + (x - x0) * 0.33, x);
      } else if (what === 'rocks') {
        const x = between(rng, -6, 6);
        this.path.push({ d: start + 30, x }, { d: end - 5, x });
        this.scatter('rock', start, end, 10 + Math.round(hard * 8), 2.6);
        this.scatter('tree', start, end, 6, 3.6);
        this.flakeLine(start + 32, start + 48, x, x);
      } else if (what === 'ramp') {
        const x = clamp(x0 + between(rng, -4, 4), -5.5, 5.5);
        const at = start + 18;
        this.path.push({ d: at, x }, { d: at + 40, x });
        this.add('ramp', at, x);
        const far = this.pace * 1.55;
        this.flakeLine(at + 3, at + far, x, x, 3.4);
        this.add('big', at + far * 0.52, x, { y: 4.4 });
        // Debajo del salto, rocas: por el aire se pasa.
        for (let i = 0; i < 3; i++) this.add('rock', at + 9 + i * 3.4, x + (i - 1) * 2.1, { s: 1 });
        end = at + 44;
      } else if (what === 'logs') {
        for (let i = 0; i < 2; i++) {
          const x = clamp(x0 + (i ? 1 : -1) * between(rng, 0, 3), -5, 5);
          this.add('log', start + 16 + i * 30, x);
          this.scatter('tree', start + 10 + i * 30, start + 22 + i * 30, 3, 5);
          this.flakeLine(start + 12 + i * 30, start + 21 + i * 30, x, x, 1.5);
        }
        this.path.push({ d: start + 46, x: x0 });
        end = start + 66;
      } else if (what === 'skiers') {
        const x = between(rng, -5, 5);
        this.path.push({ d: start + 40, x });
        for (let i = 0; i < 3; i++) this.add('skier', start + 40 + i * 14, clamp(x + (i % 2 ? 3.4 : -3.4), -8, 8), { v: 6 + rng() * 3, s: Math.floor(rng() * 4) });
        this.flakeLine(start + 14, start + 36, x, x);
      } else if (what === 'snowmen') {
        const x = between(rng, -5, 5);
        this.path.push({ d: start + 24, x });
        for (let i = 0; i < 4; i++) this.add('snowman', start + 22 + i * 9, x + Math.sin(i * 1.4) * 2.4);
        this.scatter('tree', start, end, 8, 4.4);
      } else {
        const x = between(rng, -6.5, 6.5);
        this.path.push({ d: start + 50, x });
        this.flakeLine(start + 6, start + 28, x0, x);
        this.flakeLine(start + 32, start + 50, x, -x * 0.5);
        if (rng() < 0.6) this.add('snowman', start + 54, -x * 0.5);
        this.scatter('tree', start, end, 9 + Math.round(hard * 6), 3.2);
      }
      this.powerIn -= 1;
      if (this.powerIn <= 0) {
        this.powerIn = 4 + Math.floor(rng() * 3);
        const spot = this.along(end - 4);
        this.add(pick(rng, POWERS), end - 4, clamp(spot + between(rng, -2.4, 2.4), -8, 8), { y: 0.3 });
      } else if (rng() < 0.05 + this.up.flakes * 0.05) this.add('big', end - 4, this.along(end - 4), { y: 0.3 });
      // Los lados, siempre con bosque: así se ve por dónde va la pista.
      for (let d = start; d < end; d += 3.6) for (const side of [-1, 1]) if (rng() < 0.8) this.add('tree', d + rng() * 3, side * between(rng, EDGE + 2.5, EDGE + 17), { s: between(rng, 0.9, 1.7) });
      this.made = end;
    }
  }
  /** Por dónde pasa el camino libre en ese punto. */
  along(d: number) {
    const i = this.path.findIndex((spot) => spot.d >= d);
    if (i <= 0) return this.path.at(i === 0 ? 0 : -1)!.x;
    const [a, b] = [this.path[i - 1]!, this.path[i]!];
    return a.x + ((b.x - a.x) * (d - a.d)) / Math.max(0.01, b.d - a.d);
  }
  private scatter(kind: ItemKind, from: number, to: number, count: number, room: number) {
    for (let i = 0; i < count; i++) {
      const d = from + ((i + this.rng()) / count) * (to - from);
      const x = between(this.rng, -EDGE, EDGE);
      if (Math.abs(x - this.along(d)) > room) this.add(kind, d, x, { s: between(this.rng, 0.85, 1.25) });
    }
  }

  jump() {
    if (this.over || this.stun > 0 || this.rocket > 0) return false;
    if (this.y > 0.05) {
      if (this.trick) return false;
      this.trick = { kind: this.tricks % TRICKS.length, t: 0 };
      this.tricks += 1;
      return true;
    }
    this.vy = 6.4;
    this.y = 0.06;
    this.counts.jumps += 1;
    this.events.push({ type: 'jump' });
    return true;
  }

  step(dt: number) {
    if (this.over) return;
    for (const key of ['magnet', 'double', 'safe', 'stun'] as const) this[key] = Math.max(0, this[key] - dt);
    const flying = this.rocket > 0;
    if (flying) {
      this.rocket = Math.max(0, this.rocket - dt);
      if (this.rocket === 0) {
        this.safe = 1.2;
        this.vy = 0;
      }
    }
    const steer = this.stun > 0 ? 0 : clamp(this.steer, -1, 1);
    this.angle = damp(this.angle, steer * 0.8, this.y > 0.3 && !flying ? 2.6 : 7.5, dt);
    const powder = Math.abs(this.x) > EDGE + 0.6 && !flying;
    const goal = (this.pace + this.up.speed * 0.35) * (flying ? 1.75 : powder ? 0.55 : 1) * (this.stun > 0 ? 0.12 : 1);
    this.speed = damp(this.speed, goal, this.stun > 0 ? 5 : powder ? 3 : flying ? 3 : 1.15, dt);
    const before = this.d;
    this.x = clamp(this.x + Math.sin(this.angle) * this.speed * dt * 1.05, -EDGE - 3, EDGE + 3);
    this.d += (0.35 + 0.65 * Math.cos(this.angle)) * this.speed * dt;
    this.fly(dt, flying);
    this.touch(before);
    // El alud nunca se queda muy atrás, y cada vez aprieta más.
    this.lead = Math.min(LEAD, this.lead + (this.d - before) - this.pace * (0.92 + Math.min(0.06, this.d / 60_000)) * dt);
    if (this.lead <= 0) {
      this.over = true;
      this.events.push({ type: 'caught' });
      return;
    }
    const zone = zoneAt(this.d);
    if (zone > this.zone) {
      this.zone = zone;
      this.events.push({ type: 'zone', zone });
    }
    this.grow();
    this.items = this.items.filter((item) => !item.gone && item.d > this.d - 14);
    this.gates = this.gates.filter((gate) => gate.d > this.d - 14);
    while (this.path.length > 2 && this.path[1]!.d < this.d - 20) this.path.shift();
  }

  private fly(dt: number, flying: boolean) {
    if (flying) {
      this.y = damp(this.y, 1.9, 5, dt);
      this.trick = null;
      return;
    }
    if (this.y <= 0) return;
    this.counts.air += dt;
    this.vy -= GRAVITY * dt;
    this.y += this.vy * dt;
    if (this.trick) {
      this.trick.t += dt / TRICK_TIME;
      if (this.trick.t >= 1) {
        const points = 20 * this.multiplier;
        this.points += points;
        this.combo += 1;
        this.counts.tricks += 1;
        this.events.push({ type: 'trick', name: TRICKS[this.trick.kind]!, points });
        this.trick = null;
      }
    }
    if (this.y > 0) return;
    this.y = 0;
    this.vy = 0;
    // Aterrizar a media vuelta es un batacazo; casi terminada, vale.
    if (this.trick && this.trick.t < 0.72) this.crash();
    this.trick = null;
    if (this.stun === 0) this.events.push({ type: 'land' });
  }

  private touch(before: number) {
    for (const gate of this.gates) {
      if (gate.state !== 'ahead' || gate.d > this.d) continue;
      const off = Math.abs(this.x - gate.x);
      if (off > gate.half + 0.25) {
        gate.state = 'missed';
        if (this.rocket > 0) continue;
        this.combo = 0;
        this.events.push({ type: 'miss' });
        continue;
      }
      gate.state = 'done';
      this.combo += 1;
      this.counts.gates += 1;
      const clean = off < gate.half * 0.35;
      const points = (clean ? 4 : 2) * this.multiplier;
      this.points += points;
      this.events.push({ type: 'gate', gate, points, clean });
    }
    for (const item of this.items) {
      if (item.kind === 'skier') item.d += item.v / 120;
      const dx = Math.abs(item.x - this.x);
      const solid = SOLID[item.kind];
      if (solid) {
        if (item.d < before - 0.4 || item.d > this.d + 0.4 || dx > solid.r * (item.kind === 'log' || item.kind === 'skier' ? 1 : item.s) + 0.25 || this.y > solid.h || this.rocket > 0 || this.safe > 0) continue;
        if (item.kind !== 'tree') item.gone = item.kind === 'skier' ? false : this.helmet;
        this.crash();
        return;
      }
      if (item.gone) continue;
      if (item.kind === 'ramp') {
        if (item.d > this.d || item.d < before - 0.2 || dx > 2.1 || this.y > 0.5 || this.rocket > 0) continue;
        this.y = 0.7;
        this.vy = 8.6 + this.speed * 0.09;
        this.trick = null;
        this.events.push({ type: 'ramp' });
        continue;
      }
      const pull = this.magnet > 0 && (item.kind === 'flake' || item.kind === 'big');
      if (pull && item.d - this.d < 14 && item.d > this.d - 2 && dx < 9) {
        item.x = damp(item.x, this.x, 9, 1 / 120);
        item.y = damp(item.y, this.y, 9, 1 / 120);
      }
      if (item.d < before - 0.9 || item.d > this.d + 0.9 || dx > (item.kind === 'flake' ? 1.15 : 1.4) || Math.abs(item.y - this.y) > 1.5) continue;
      item.gone = true;
      if (item.kind === 'flake' || item.kind === 'big') {
        this.flakes += item.kind === 'big' ? 5 : 1;
        this.events.push({ type: 'flake', item });
      } else if (item.kind === 'snowman') {
        const points = 3 * this.multiplier;
        this.points += points;
        this.combo += 1;
        this.counts.smashes += 1;
        this.events.push({ type: 'smash', item, points });
      } else this.power(item, item.kind as Power);
    }
  }

  private power(item: Item, kind: Power) {
    this.counts.powers += 1;
    if (kind === 'helmet') this.helmet = true;
    else if (kind === 'magnet') this.magnet = this.magnetTime();
    else if (kind === 'double') this.double = this.doubleTime();
    else this.rocket = this.rocketTime();
    this.events.push({ type: 'power', item, kind });
  }

  private crash() {
    this.trick = null;
    this.combo = 0;
    if (this.helmet) {
      this.helmet = false;
      this.safe = 1.4;
      this.events.push({ type: 'saved' });
      return;
    }
    this.stun = 0.95;
    this.safe = 2.3;
    this.vy = 0;
    this.y = 0;
    this.events.push({ type: 'crash' });
  }
}
