import { between, clamp, createRng, damp } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

export type Kind = 'clap' | 'swat' | 'spray' | 'racket' | 'lamp';
export const REACH: Record<Kind, number> = { clap: 1.45, swat: 1.6, spray: 2.05, racket: 1.05, lamp: 1.9 };
/** Lo que tarda cada golpe en llegar y lo que sigue haciendo daño después. */
const WARN: Record<Kind, number> = { clap: 1.1, swat: 1.05, spray: 1.15, racket: 1.35, lamp: 1.5 };
const STAY: Record<Kind, number> = { clap: 0.05, swat: 0.05, spray: 1.3, racket: 0.55, lamp: 2.6 };
/** La raqueta barre una línea entera: `flip` dice si va en vertical. */
export interface Threat { kind: Kind; x: number; z: number; t: number; full: number; angle: number; flip: boolean; dir: number; done: boolean }
export interface Drop { x: number; z: number; left: number; limb: number; gold: boolean }
export type NightEvent = { type: 'bite' | 'strike' | 'near' | 'hurt' | 'night' | 'dash' | 'over' | 'gone'; x: number; z: number; kind?: Kind; value?: number };
export const DROP_TIME = 7.5;

/** Una noche tras otra: picar sin que te piquen a ti. */
export class Night {
  x = 0;
  z = 1.5;
  vx = 0;
  vz = 0;
  lives: number;
  safe = 1;
  dash = 0;
  charge = 1;
  night = 1;
  bitten = 0;
  combo = 0;
  score = 0;
  time = 0;
  over = false;
  /** Descanso entre noches: nadie golpea. */
  rest = 1.6;
  goal: { x: number; z: number } | null = null;
  steer = { x: 0, z: 0 };
  threats: Threat[] = [];
  drop: Drop;
  readonly events: NightEvent[] = [];
  readonly counts = { bites: 0, near: 0, nights: 0, dashes: 0, clean: 0, combo: 0, drops: 0 };
  readonly w: number;
  readonly d: number;
  private readonly most: number;
  private next = 1.2;
  private touched = false;
  private comboLeft = 0;
  private bag: Kind[] = [];
  private readonly rng: Rng;
  private readonly up: { speed: number; dash: number; nerve: number; straw: number };

  constructor(seed: number, tall = false, { speed = 0, lives = 0, dash = 0, nerve = 0, straw = 0 } = {}) {
    this.rng = createRng(seed);
    [this.w, this.d] = tall ? [4.1, 6.6] : [7.4, 4.3];
    this.up = { speed, dash, nerve, straw };
    this.most = 3 + lives;
    this.lives = this.most;
    this.drop = this.place();
  }

  get need() { return Math.min(16, 5 + this.night * 2); }
  get hard() { return clamp((this.night - 1) / 5 + this.bitten * 0.01, 0, 1); }

  private emit(type: NightEvent['type'], x: number, z: number, extra: Partial<NightEvent> = {}) {
    this.events.push({ type, x, z, ...extra });
  }

  private place(): Drop {
    for (let i = 0; ; i++) {
      const [x, z] = [between(this.rng, 0.7 - this.w, this.w - 0.7), between(this.rng, 1 - this.d, this.d - 0.7)];
      if (Math.hypot(x - this.x, z - this.z) > 3.4 || i > 20) return { x, z, left: DROP_TIME, limb: Math.floor(this.rng() * 3), gold: this.rng() < 0.12 };
    }
  }

  boost() {
    if (this.charge < 1 || this.over) return;
    this.charge = 0;
    this.dash = 0.24;
    this.counts.dashes += 1;
    this.emit('dash', this.x, this.z);
  }

  step(dt: number) {
    if (this.over) return;
    this.time += dt;
    for (const key of ['safe', 'dash', 'rest', 'comboLeft'] as const) this[key] = Math.max(0, this[key] - dt);
    if (this.comboLeft === 0) this.combo = 0;
    this.charge = Math.min(1, this.charge + dt / (2.6 - this.up.dash * 0.35));
    let [wx, wz] = [this.steer.x, this.steer.z];
    if (this.goal && !wx && !wz) [wx, wz] = [(this.goal.x - this.x) / 0.7, (this.goal.z - this.z) / 0.7];
    const m = Math.max(1, Math.hypot(wx, wz));
    const top = 6.4 + this.up.speed * 0.45;
    if (this.dash > 0) {
      const speed = Math.max(0.01, Math.hypot(this.vx, this.vz));
      if (speed > 0.5) [this.vx, this.vz] = [(this.vx / speed) * 17, (this.vz / speed) * 17];
    } else {
      this.vx = damp(this.vx, (wx / m) * top, 9, dt);
      this.vz = damp(this.vz, (wz / m) * top, 9, dt);
    }
    this.x = clamp(this.x + this.vx * dt, -this.w, this.w);
    this.z = clamp(this.z + this.vz * dt, -this.d, this.d);
    this.bite(dt);
    if (this.rest === 0) {
      this.next -= dt;
      if (this.next <= 0) this.threaten();
    }
    for (const threat of this.threats) this.advance(threat, dt);
    this.threats = this.threats.filter((threat) => threat.t > -STAY[threat.kind] - 0.35);
  }

  private bite(dt: number) {
    const { drop } = this;
    drop.left -= dt;
    if (drop.left <= 0) {
      this.emit('gone', drop.x, drop.z);
      this.drop = this.place();
      return;
    }
    if (Math.hypot(drop.x - this.x, drop.z - this.z) > 0.85) return;
    const value = (8 + Math.ceil(drop.left)) * (drop.gold ? 3 : 1);
    this.score += value;
    this.bitten += 1;
    this.counts.bites += 1;
    this.counts.drops += (drop.gold ? 5 : 2) + (this.rng() < this.up.straw * 0.25 ? 1 : 0);
    this.emit('bite', drop.x, drop.z, { value });
    this.drop = this.place();
    if (this.bitten < this.need) return;
    this.counts.nights += 1;
    if (!this.touched) this.counts.clean += 1;
    const prize = 40 + this.night * 20;
    this.score += prize;
    this.counts.drops += 4 + this.night;
    this.night += 1;
    this.bitten = 0;
    this.touched = false;
    this.lives = Math.min(this.lives + 1, this.most);
    this.rest = 2.8;
    this.safe = 2;
    this.threats = [];
    this.emit('night', 0, 0, { value: prize });
  }

  private kind(): Kind {
    if (this.bag.length === 0) {
      const { night } = this;
      this.bag = ['clap', 'clap', 'swat', ...(night > 1 ? ['spray', 'swat'] as const : []), ...(night > 2 ? ['racket', 'racket'] as const : []), ...(night > 3 ? ['lamp'] as const : [])];
      // La primera noche empieza solo con palmadas.
      if (this.counts.bites < 2) this.bag = ['clap', 'clap'];
    }
    return this.bag.splice(Math.floor(this.rng() * this.bag.length), 1)[0]!;
  }

  private threaten() {
    const { hard, rng } = this;
    const count = this.night > 1 && rng() < 0.15 + hard * 0.6 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const kind = this.kind();
      // Apunta adonde vas, no adonde estás; el segundo cierra la salida.
      const lead = i === 0 ? between(rng, 0.25, 0.75) : 0;
      const spread = i === 0 ? 0 : 2.6;
      const full = WARN[kind] * (1 - hard * 0.38);
      this.threats.push({
        kind, t: full, full, done: false, flip: rng() < 0.4, dir: rng() < 0.5 ? 1 : -1, angle: between(rng, -0.5, 0.5),
        x: clamp(this.x + this.vx * lead + between(rng, -spread, spread), -this.w, this.w),
        z: clamp(this.z + this.vz * lead + between(rng, -spread, spread), -this.d, this.d),
      });
    }
    this.next = Math.max(0.45, 1.3 - hard * 0.8) * between(rng, 0.8, 1.2);
  }

  /** Distancia al peligro: círculo para casi todo, franja para la raqueta. */
  away(threat: Threat, x = this.x, z = this.z) {
    if (threat.kind === 'racket') return Math.abs(threat.flip ? x - threat.x : z - threat.z);
    return Math.hypot(threat.x - x, threat.z - z);
  }

  /** Por dónde va la raqueta mientras barre. */
  sweep({ t, flip, dir }: Threat) {
    const half = (flip ? this.d : this.w) + 2;
    return dir * (clamp(-t / STAY.racket, 0, 1) * 2 - 1) * half;
  }

  private advance(threat: Threat, dt: number) {
    threat.t -= dt;
    const reach = REACH[threat.kind];
    const far = this.away(threat);
    const live = threat.t <= 0 && threat.t > -STAY[threat.kind];
    const near = threat.kind !== 'racket' || Math.abs((threat.flip ? this.z : this.x) - this.sweep(threat)) < 1.4;
    if (live && near && far < reach && this.safe <= 0 && this.dash <= 0) this.hurt(threat);
    if (threat.t > 0 || threat.done || this.over) return;
    threat.done = true;
    this.emit('strike', threat.x, threat.z, { kind: threat.kind });
    if (far < reach || far > reach * 1.75 || this.safe > 0) return;
    this.combo += 1;
    this.comboLeft = 4;
    this.counts.near += 1;
    this.counts.combo = Math.max(this.counts.combo, this.combo);
    const value = (4 + this.up.nerve) * Math.min(this.combo, 5);
    this.score += value;
    this.emit('near', this.x, this.z, { value });
  }

  private hurt(threat: Threat) {
    this.lives -= 1;
    this.safe = 1.8;
    this.combo = 0;
    this.touched = true;
    this.emit('hurt', this.x, this.z, { kind: threat.kind });
    if (this.lives > 0) return;
    this.over = true;
    this.emit('over', this.x, this.z, { kind: threat.kind });
  }
}
