import { between, clamp, createRng, damp } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

/** Todo en metros. El río baja solo y hace eses; `d` es lo recorrido. */
export const PLACE = 420;
const DROP = 2.6;
export type Kind = 'rock' | 'log' | 'fish' | 'swirl' | 'croc' | 'gate' | 'turbo' | 'ring' | 'ramp';
export interface Thing { kind: Kind; d: number; x: number; r: number; vx: number; gone: boolean; phase: number }
export type RiverEvent = { type: 'fish' | 'gate' | 'miss' | 'turbo' | 'ring' | 'saved' | 'hit' | 'smash' | 'jump' | 'splash' | 'sunk'; x: number; d: number; by?: Kind | 'bank'; streak?: number };

export class River {
  d = 0;
  x: number;
  vx = 0;
  y = 0;
  vy = 0;
  turn = 0;
  lives: number;
  safe = 0;
  turbo = 0;
  shield = false;
  over = false;
  started = 0;
  streak = 0;
  bonus = 0;
  things: Thing[] = [];
  readonly falls: number[] = [];
  /** Lo que ya se ha bajado en cascadas que quedaron muy atrás. */
  private sunk = 0;
  readonly events: RiverEvent[] = [];
  readonly counts = { fish: 0, falls: 0, gates: 0, turbos: 0, streak: 0 };
  private next = 26;
  private nextFall = 95;
  private readonly wave: number;
  private readonly rng: Rng;
  private readonly up: { paddle: number; net: number; turbo: number; shield: number };

  constructor(seed: number, { paddle = 0, hull = 0, net = 0, turbo = 0, shield = 0 } = {}) {
    this.rng = createRng(seed);
    this.wave = this.rng() * 6;
    this.up = { paddle, net, turbo, shield };
    this.lives = 3 + hull;
    this.x = this.center(0);
    while (this.next < 90) this.spawn();
  }

  get speed() {
    return (8.8 + Math.min(this.d / 62, 9)) * (this.turbo > 0 ? 1.55 : 1);
  }
  get metres() {
    return Math.floor(this.d);
  }
  get score() {
    return this.metres + this.bonus;
  }

  /** El cauce se retuerce más cuanto más abajo. */
  center(d: number) {
    const wild = clamp((d - 20) / 200, 0, 1);
    return (Math.sin(d / 19 + this.wave) - Math.sin(this.wave)) * (2 + wild * 2) * clamp(d / 40, 0, 1) + Math.sin(d / 8 + 2) * 0.7 * wild;
  }
  half(d: number) {
    return 6.6 - clamp(d / 380, 0, 1.5) + Math.sin(d / 14) * 0.6;
  }
  /** Altura del agua: baja un escalón en cada cascada. */
  level(d: number) {
    let y = this.sunk;
    for (const fall of this.falls) if (d > fall) y -= DROP * clamp((d - fall) / 1.6, 0, 1);
    return y;
  }

  /** Altura del valle: baja lo mismo que el río, pero en cuesta. */
  slope(d: number) {
    let y = this.sunk;
    for (const fall of this.falls) {
      const t = clamp((d - fall + 2) / 24, 0, 1);
      y -= DROP * t * t * (3 - 2 * t);
    }
    return y;
  }

  private spawn() {
    const { rng } = this;
    const d = this.next;
    const half = this.half(d) - 1;
    const hard = clamp(d / 900, 0, 1);
    const add = (kind: Kind, x: number, r: number, at = d, vx = 0) => this.things.push({ kind, d: at, x: this.center(at) + x, r, vx, gone: false, phase: rng() * 6 });
    if (d > this.nextFall) {
      this.falls.push(d + 4);
      for (let i = 0; i < 4; i++) add('fish', 0, 0.6, d + 5.5 + i * 1.5);
      this.nextFall = d + between(rng, 85, 150);
      this.next = d + 17;
      return;
    }
    const roll = rng();
    if (roll < 0.13 && d > 70) add('log', between(rng, -half, half) * 0.6, 1.6, d, (rng() < 0.5 ? -1 : 1) * between(rng, 1.2, 2.9));
    else if (roll < 0.23 && d > 140) add('swirl', between(rng, -half, half) * 0.7, 1.8);
    else if (roll < 0.34 && d > 220) add('croc', between(rng, -half, half) * 0.7, 1.3, d, (rng() < 0.5 ? -1 : 1) * between(rng, 0.8, 1.8));
    else if (roll < 0.52) add('gate', between(rng, -half + 1.4, half - 1.4), 1.5);
    else if (roll < 0.58) add('turbo', between(rng, -half + 1, half - 1) * 0.8, 1);
    else if (roll < 0.6 + this.up.shield * 0.015) add('ring', between(rng, -half + 1, half - 1) * 0.8, 0.9);
    else {
      // Siempre queda un paso de al menos dos canoas.
      const gap = between(rng, -half + 1.7, half - 1.7);
      for (const side of [-1, 1]) {
        const room = side < 0 ? gap - 2 + half : half - gap - 2;
        if (room < 1 || rng() > 0.8 + hard * 0.15) continue;
        const r = between(rng, 0.8, Math.min(1.45, room * 0.6 + 0.3));
        add('rock', gap + side * (2 + r + rng() * Math.max(0, room - r * 2)), r);
      }
      if (rng() < 0.6) for (let i = 0; i < 3; i++) add('fish', gap, 0.6, d - 1.6 + i * 1.6);
    }
    this.next += between(rng, 6.4, 9) + this.speed * 0.12;
  }

  step(dt: number, turn: number) {
    if (this.over) return;
    this.started += dt;
    const from = this.d;
    this.d += this.speed * clamp(this.started / 0.8, 0.3, 1) * dt;
    this.safe = Math.max(0, this.safe - dt);
    this.turbo = Math.max(0, this.turbo - dt);
    while (this.next < this.d + 90) this.spawn();
    this.turn = turn;
    const air = this.y > this.level(this.d) + 0.25;
    this.vx = damp(this.vx, turn * (11.2 + this.speed * 0.25) * (1 + this.up.paddle * 0.06), air ? 2 : 6 + this.up.paddle * 0.6, dt);
    this.x += this.vx * dt;
    this.fly(from, dt);
    const [c, h] = [this.center(this.d), this.half(this.d) - 0.6];
    if (Math.abs(this.x - c) > h) {
      const side = Math.sign(this.x - c);
      this.x = c + side * h;
      const drift = (this.center(this.d + 0.5) - this.center(this.d - 0.5)) * this.speed;
      if ((this.vx - drift) * side > 1) this.hurt('bank');
      this.vx = -side * 3;
    }
    for (const thing of this.things) this.touch(thing, air, dt);
    if (this.things.length > 70) this.things = this.things.filter((thing) => thing.d > this.d - 14);
    while (this.falls.length > 12) {
      this.falls.shift();
      this.sunk -= DROP;
    }
  }

  private fly(from: number, dt: number) {
    const water = this.level(this.d);
    if (this.falls.some((fall) => from <= fall && this.d > fall)) {
      this.vy = 4.6;
      this.counts.falls += 1;
      this.bonus += 10;
      this.emit('jump');
    }
    this.vy -= 17 * dt;
    this.y += this.vy * dt;
    if (this.y > water) return;
    if (this.vy < -4) this.emit('splash');
    this.y = water;
    this.vy = 0;
  }

  private emit(type: RiverEvent['type'], extra: Partial<RiverEvent> = {}) {
    this.events.push({ type, x: this.x, d: this.d, ...extra });
  }

  private touch(thing: Thing, air: boolean, dt: number) {
    const dy = thing.d - this.d;
    if (thing.vx && dy < 45) {
      thing.x += thing.vx * dt;
      const edge = this.center(thing.d);
      if (Math.abs(thing.x - edge) > this.half(thing.d) - thing.r) thing.vx = -Math.sign(thing.x - edge) * Math.abs(thing.vx);
    }
    if (thing.gone || Math.abs(dy) > 5) return;
    const dx = thing.x - this.x;
    if (thing.kind === 'swirl') {
      const pull = 1 - Math.hypot(dx, dy) / 5;
      if (pull > 0 && !air) this.vx += Math.sign(dx) * pull * 38 * dt;
    }
    if (thing.kind === 'gate') {
      if (dy > 0) return;
      thing.gone = true;
      const hit = Math.abs(dx) < 1.6;
      this.streak = hit ? this.streak + 1 : 0;
      if (hit) {
        this.counts.gates += 1;
        this.counts.streak = Math.max(this.counts.streak, this.streak);
        this.bonus += 5 * Math.min(6, this.streak);
        this.emit('gate', { x: thing.x, d: thing.d, streak: this.streak });
      }
      return;
    }
    const good = thing.kind === 'fish' || thing.kind === 'turbo' || thing.kind === 'ring';
    if (good) {
      const reach = 1.25 + (thing.kind === 'fish' ? this.up.net * 0.35 : 0.2);
      if (Math.hypot(dx, dy) > reach) return;
      thing.gone = true;
      if (thing.kind === 'fish') {
        this.counts.fish += 1;
        this.bonus += 3;
      } else if (thing.kind === 'turbo') {
        this.turbo = 2.6 + this.up.turbo * 0.5;
        this.counts.turbos += 1;
      } else this.shield = true;
      this.emit(thing.kind as 'fish' | 'turbo' | 'ring', { x: thing.x, d: thing.d });
      return;
    }
    if (air) return;
    const near = thing.kind === 'log' || thing.kind === 'croc' ? Math.abs(dx) < thing.r + 0.45 && Math.abs(dy) < 1.15 : Math.hypot(dx, Math.max(0, Math.abs(dy) - 0.8)) < thing.r * (thing.kind === 'swirl' ? 0.3 : 0.88) + 0.42;
    if (!near) return;
    if (this.turbo > 0 && thing.kind !== 'swirl') {
      thing.gone = true;
      this.bonus += 5;
      this.emit('smash', { x: thing.x, d: thing.d, by: thing.kind });
      return;
    }
    if (thing.kind !== 'rock') thing.gone = true;
    this.vx += Math.sign(-dx || 1) * 6;
    this.hurt(thing.kind);
  }

  private hurt(by: Kind | 'bank') {
    if (this.safe > 0 || this.over || this.turbo > 0) return;
    this.safe = 1.5;
    if (this.shield) {
      this.shield = false;
      this.emit('saved');
      return;
    }
    this.lives -= 1;
    this.streak = 0;
    this.emit('hit', { by });
    if (this.lives > 0) return;
    this.over = true;
    this.emit('sunk', { by });
  }
}
