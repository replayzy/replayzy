import { clamp, createRng } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';
import type { Level } from './levels';

/** De los pies al centro de la nave. */
export const FEET = 1.5;
export const CEILING = 46;
const STEP_X = 1.6;
export type FlightEvent = { type: 'board' | 'fuel' | 'gem' | 'land' | 'bump' | 'rock' | 'crash' | 'win' | 'missing' | 'burst'; x: number; y: number; value?: number };
export interface Pad { x: number; y: number; w: number; base: boolean; waiting: boolean }
export interface Rock { x: number; y: number; vx: number; vy: number; r: number }
export interface Vent { x: number; y: number; phase: number }

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Vuelo de rescate visto de lado: gravedad, poco combustible y mucha inercia. */
export class Flight {
  readonly pads: Pad[] = [];
  readonly gems: { x: number; y: number; taken: boolean }[] = [];
  readonly vents: Vent[] = [];
  readonly length: number;
  rocks: Rock[] = [];
  x = 10;
  y = 33;
  vx = 3;
  vy = -1;
  tilt = 0;
  fuel = 100;
  thrust = 0;
  hull: number;
  readonly armor: number;
  aboard = 0;
  /** Plataforma en la que está posada. */
  rest: Pad | null = null;
  settle = 0;
  safe = 0;
  time = 0;
  state: 'fly' | 'won' | 'lost' = 'fly';
  turn = 0;
  burn = false;
  readonly events: FlightEvent[] = [];
  readonly counts = { crew: 0, gems: 0, soft: 0, dodged: 0 };
  private readonly profile: number[] = [];
  private readonly rng: Rng;
  private timer: number;

  constructor(readonly level: Level, readonly up: { fuel?: number; power?: number; legs?: number; hull?: number } = {}) {
    const rng = createRng(Number(level.id) * 977 + 13);
    this.rng = rng;
    this.hull = this.armor = 3 + (up.hull ?? 0);
    this.timer = level.rocks + 2;
    let x = 34;
    for (let i = 0; i <= level.crew; i++) {
      const base = i === level.crew;
      this.pads.push({ x: x + rng() * 8, y: 2.5 + rng() * 6 * level.rough, w: level.pad + (base ? 1.5 : 0), base, waiting: !base });
      x += 32 + rng() * 7;
    }
    this.length = this.pads.at(-1)!.x + 24;
    const phase = rng() * 20;
    for (let i = 0; i * STEP_X <= this.length + 80; i++) this.profile.push(this.shape(i * STEP_X - 40, phase) + rng() * 0.7);
    // Un cristal en cada tercio del camino, entre plataformas y a distinta altura.
    for (let i = 0; i < 3; i++) {
      const gx = 22 + ((this.pads.at(-1)!.x - 30) * (i + 0.5)) / 3 + (rng() - 0.5) * 6;
      this.gems.push({ x: gx, y: Math.min(CEILING - 10, this.ground(gx) + 8 + rng() * 9), taken: false });
    }
    for (let i = 0; i < level.vents; i++) {
      const a = this.pads[i % (this.pads.length - 1)]!;
      const b = this.pads[(i % (this.pads.length - 1)) + 1]!;
      const vx = (a.x + b.x) / 2 + (i >= this.pads.length - 1 ? 5 : -1);
      this.vents.push({ x: vx, y: this.ground(vx), phase: rng() * 5 });
    }
  }

  private shape(x: number, phase: number) {
    const u = x / 12 + phase;
    let y = 5.5 + (Math.sin(u) + Math.sin(u * 2.6) * 0.5 + Math.sin(u * 0.55) * 0.9) * 5.2 * this.level.rough;
    // Los bordes del mapa son montañas.
    y += Math.max(0, 6 - x) * 0.9 + Math.max(0, x - this.length + 6) * 1.1;
    y = Math.max(0.4, y);
    for (const pad of this.pads) {
      const near = Math.abs(x - pad.x) - pad.w / 2 - 1.2;
      if (near < 9) y = near <= 0 ? pad.y : pad.y + (y - pad.y) * smooth(near / 9);
    }
    return y;
  }

  ground(x: number) {
    const u = clamp((x + 40) / STEP_X, 0, this.profile.length - 1.001);
    const i = Math.floor(u);
    const pad = this.pads.find((item) => Math.abs(item.x - x) < item.w / 2);
    return pad ? pad.y : this.profile[i]! + (this.profile[i + 1]! - this.profile[i]!) * (u - i);
  }

  /** Cuánto se puede bajar sin rasguños. */
  get soft() { return 4.8 + (this.up.legs ?? 0) * 0.35; }
  get goal() { return this.pads.find((pad) => pad.waiting) ?? this.pads.at(-1)!; }
  erupting(vent: Vent) { return (this.time + vent.phase) % 5.2 > 3.4; }

  private emit(type: FlightEvent['type'], x = this.x, y = this.y, value = 0) { this.events.push({ type, x, y, value }); }

  step(dt: number) {
    this.time += dt;
    if (this.state !== 'fly') return;
    this.safe = Math.max(0, this.safe - dt);
    this.storm(dt);
    if (this.state !== 'fly') return;
    const on = this.burn && this.fuel > 0;
    if (this.rest) {
      this.wait(dt, on);
      if (this.rest) return;
    }
    this.tilt = clamp(this.tilt + this.turn * 1.9 * dt, -1.1, 1.1);
    // Sin tocar los mandos, la nave se endereza sola.
    if (this.turn === 0) this.tilt -= Math.sign(this.tilt) * Math.min(Math.abs(this.tilt), 0.7 * dt);
    this.thrust = on ? Math.min(1, this.thrust + dt * 8) : Math.max(0, this.thrust - dt * 10);
    if (on) {
      const power = 13 + (this.up.power ?? 0) * 0.6;
      this.fuel = Math.max(0, this.fuel - (8.6 - (this.up.fuel ?? 0) * 0.7) * dt);
      this.vx += Math.sin(this.tilt) * power * dt;
      this.vy += Math.cos(this.tilt) * power * dt;
    }
    this.vy -= this.level.gravity * dt;
    this.vx += this.level.wind * dt;
    for (const vent of this.vents) if (this.erupting(vent) && Math.abs(vent.x - this.x) < 2.6 && this.y < vent.y + 24) this.vy += 24 * dt;
    this.vx = clamp(this.vx, -16, 16);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.x < 3 || this.x > this.length - 3) {
      this.x = clamp(this.x, 3, this.length - 3);
      this.vx *= -0.3;
    }
    if (this.y > CEILING) {
      this.y = CEILING;
      this.vy = Math.min(0, this.vy);
    }
    for (const gem of this.gems) {
      if (gem.taken || Math.hypot(gem.x - this.x, gem.y - this.y) > 2.9) continue;
      gem.taken = true;
      this.counts.gems += 1;
      this.emit('gem', gem.x, gem.y);
    }
    const floor = Math.max(this.ground(this.x - 1.4), this.ground(this.x + 1.4));
    if (this.y - FEET <= floor) this.touch(floor);
  }

  /** Posada: sube quien espera, se llena el depósito y se puede volver a despegar. */
  private wait(dt: number, on: boolean) {
    const pad = this.rest!;
    this.settle += dt;
    this.thrust = 0;
    this.tilt = 0;
    if (pad.waiting && this.settle > 1.1) {
      pad.waiting = false;
      this.aboard += 1;
      this.counts.crew += 1;
      this.fuel = Math.min(100, this.fuel + 45);
      this.emit('board', pad.x, pad.y);
    }
    if (pad.base && this.settle > 0.5) {
      if (this.pads.every((item) => !item.waiting)) {
        this.state = 'won';
        this.emit('win');
        return;
      }
      if (this.settle - dt <= 0.5) this.emit('missing');
    }
    if (!on || pad.waiting) return;
    this.rest = null;
    this.vy = 1.6;
    this.vx = 0;
  }

  private touch(floor: number) {
    const pad = this.pads.find((item) => Math.abs(item.x - this.x) < item.w / 2 - 0.4);
    const speed = -this.vy;
    const level = Math.abs(this.tilt) < 0.34;
    this.y = floor + FEET;
    if (pad && level && speed <= this.soft && Math.abs(this.vx) < 3.6) {
      this.rest = pad;
      this.settle = 0;
      if (speed < 2.2) this.counts.soft += 1;
      this.emit('land', this.x, floor, speed);
      this.vx = this.vy = 0;
      return;
    }
    // Un golpe tonto quita blindaje y rebota; uno serio acaba la misión.
    const fatal = speed > 13 || Math.abs(this.tilt) > 1;
    if (speed > 2.6 || Math.abs(this.vx) > 4 || fatal) this.hurt(fatal, 'bump');
    this.vy = Math.max(2.4, speed * 0.42);
    const slope = this.ground(this.x + 1.4) - this.ground(this.x - 1.4);
    this.vx = this.vx * 0.55 - clamp(slope, -2, 2) * 1.4;
    this.tilt *= 0.4;
    if (this.fuel <= 0 && this.state === 'fly' && speed < 3 && !pad) this.hurt(true, 'bump');
  }

  private hurt(fatal: boolean, type: 'bump' | 'rock') {
    if (this.safe > 0 && !fatal) return;
    this.hull -= 1;
    this.safe = 1.3;
    this.emit(type);
    if (!fatal && this.hull > 0) return;
    this.hull = 0;
    this.state = 'lost';
    this.thrust = 0;
    this.emit('crash');
  }

  private storm(dt: number) {
    if (this.level.rocks > 0) {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.timer = this.level.rocks * (0.75 + this.rng() * 0.5);
        const vx = (this.rng() - 0.5) * 9;
        const vy = -11 - this.rng() * 4;
        // Cae cerca, pero deja tiempo para verlo venir.
        this.rocks.push({ x: this.x + this.vx * 1.2 + (this.rng() - 0.5) * 22 - vx * 2.4, y: this.y + 32, vx, vy, r: 0.9 + this.rng() * 0.8 });
      }
    }
    for (const rock of this.rocks) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      if (Math.hypot(rock.x - this.x, rock.y - this.y) < rock.r + 1.4 && this.safe <= 0 && !this.rest) {
        this.vx += rock.vx * 0.5;
        this.vy -= 3;
        this.emit('burst', rock.x, rock.y, rock.r);
        rock.y = -99;
        this.hurt(false, 'rock');
      } else if (rock.y > -90 && rock.y < this.ground(rock.x)) {
        this.counts.dodged += 1;
        this.emit('burst', rock.x, rock.y, rock.r);
        rock.y = -99;
      }
    }
    this.rocks = this.rocks.filter((rock) => rock.y > -90);
  }
}
