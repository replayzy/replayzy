import { between, clamp, createRng } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

/** Separación entre costillas de la cueva; 1 unidad = 1 metro y `y` crece hacia arriba. */
export const GAP = 1.5;
export const PLACE = 260;
export type Kind = 'air' | 'pearl' | 'big' | 'jelly' | 'mine' | 'fish' | 'chest' | 'torpedo' | 'shield' | 'pillar';
export interface Thing { kind: Kind; x: number; y: number; phase: number; gone: boolean; size: number }
export type CaveEvent = { type: 'pearl' | 'big' | 'air' | 'chest' | 'torpedo' | 'shield' | 'shot' | 'boom' | 'hurt' | 'saved' | 'dead' | 'empty'; x: number; y: number };

/** La cueva y el submarino: mantener sube, soltar baja. */
export class Cave {
  readonly ribs: { mid: number; half: number }[] = [];
  things: Thing[] = [];
  shots: { x: number; y: number }[] = [];
  x = 5;
  y = 0;
  vy = 0;
  up = false;
  started = false;
  over = false;
  air = 1;
  hull: number;
  safe = 0;
  shield = false;
  ammo = 0;
  time = 0;
  speed = 5.4;
  bonus = 0;
  readonly events: CaveEvent[] = [];
  readonly counts = { pearls: 0, chests: 0, shots: 0, booms: 0 };
  private walk = 0;
  private reload = 0;
  private readonly rng: Rng;
  private readonly boost: { tank: number; magnet: number; torpedo: number; luck: number };

  constructor(seed: number, { tank = 0, hull = 0, magnet = 0, torpedo = 0, luck = 0 } = {}) {
    this.rng = createRng(seed);
    this.boost = { tank, magnet, torpedo, luck };
    this.hull = 3 + hull;
    this.grow(90);
  }

  private grow(until: number) {
    const { rng } = this;
    while (this.ribs.length * GAP < until) {
      const i = this.ribs.length;
      const hard = clamp((i * GAP) / 700, 0, 1);
      this.walk = clamp(this.walk + between(rng, -1.15, 1.15) * (i < 10 ? 0 : 0.7 + hard * 0.4), -3.4, 3.4);
      const half = (i < 10 ? 4.7 : 4 - hard * 1.1) + Math.sin(i * 0.9) * 0.3;
      this.ribs.push({ mid: this.walk, half });
      if (i < 10) continue;
      const add = (kind: Kind, y: number, x = i * GAP, size = 1) => this.things.push({ kind, x, y, phase: rng() * 6, gone: false, size });
      const place = (off: number) => this.walk + between(rng, -1, 1) * Math.max(0.3, half - off);
      if (i % 26 === 0) add('air', place(1.7));
      else if (i % 12 === 5) {
        // Ristra de perlas que dibuja una curva.
        const [from, wave] = [place(2.2), rng() * 6];
        for (let k = 0; k < 6; k++) add(k === 5 && rng() < 0.4 ? 'big' : 'pearl', from + Math.sin(wave + k * 0.7) * 0.9, (i + k * 0.75) * GAP);
      } else if (i % 4 === 0) {
        const roll = rng();
        if (roll < 0.06 + this.boost.luck * 0.03) add('chest', this.walk - half + 0.7);
        else if (roll < 0.16) add('torpedo', place(1.8));
        else if (roll < 0.21) add('shield', place(1.8));
        else if (roll < 0.45) add('jelly', place(1.8));
        else if (roll < 0.62) add('mine', this.walk + (rng() < 0.5 ? -1 : 1) * (half - 1.2));
        else if (roll < 0.62 + hard * 0.2) add('fish', place(1.6), i * GAP + 9);
        else if (roll > 0.9 && i > 60) add('pillar', this.walk + (rng() < 0.5 ? -1 : 1) * half, i * GAP, 1.6 + rng() * 0.7);
        else add('big', place(1.5));
      }
    }
  }

  wall(x: number) {
    const i = clamp(x / GAP, 0, this.ribs.length - 1.01);
    const [a, b, t] = [this.ribs[Math.floor(i)]!, this.ribs[Math.floor(i) + 1]!, i % 1];
    const mid = a.mid + (b.mid - a.mid) * t;
    const half = a.half + (b.half - a.half) * t;
    return { top: mid + half, bottom: mid - half };
  }

  /** Altura real de cada cosa: las medusas flotan y los peces serpentean. */
  swim(thing: Thing) {
    if (thing.kind === 'jelly') return thing.y + Math.sin(this.time * 1.4 + thing.phase) * 0.85;
    return thing.kind === 'fish' ? thing.y + Math.sin(this.time * 3 + thing.phase) * 0.4 : thing.y;
  }

  get metres() {
    return Math.max(0, Math.floor(this.x - 5));
  }
  get score() {
    return this.metres + this.bonus;
  }

  private emit(type: CaveEvent['type'], x = this.x, y = this.y) {
    this.events.push({ type, x, y });
  }

  step(dt: number) {
    if (this.over) return;
    this.time += dt;
    if (!this.started) {
      this.y = Math.sin(this.time * 2) * 0.2;
      return;
    }
    this.speed = Math.min(9.8, 5.4 + this.x / 95);
    this.x += this.speed * dt;
    this.vy = clamp(this.vy + (this.up ? 19 : -15.5) * dt, -7.2, 6.8);
    this.y += this.vy * dt;
    this.safe = Math.max(0, this.safe - dt);
    this.air -= dt / (25 * (1 + this.boost.tank * 0.13));
    this.grow(this.x + 60);
    const { top, bottom } = this.wall(this.x);
    if (this.y + 0.45 > top || this.y - 0.45 < bottom) {
      const roof = this.y + 0.45 > top;
      this.y = roof ? top - 0.48 : bottom + 0.48;
      this.vy = roof ? -4.6 : 4.6;
      this.hurt();
    }
    this.shoot(dt);
    this.touch(dt);
    if (this.air > 0 || this.over) return;
    this.over = true;
    this.emit('empty');
  }

  private shoot(dt: number) {
    this.reload -= dt;
    if (this.ammo > 0 && this.reload <= 0) {
      const target = this.things.find((thing) => !thing.gone && (thing.kind === 'mine' || thing.kind === 'fish' || thing.kind === 'jelly') && thing.x > this.x + 2 && thing.x < this.x + 11 && Math.abs(this.swim(thing) - this.y) < 0.95);
      if (target) {
        this.reload = 0.4;
        this.ammo -= 1;
        this.counts.shots += 1;
        this.shots.push({ x: this.x + 1, y: this.y - 0.1 });
        this.emit('shot');
      }
    }
    this.shots = this.shots.filter((shot) => {
      shot.x += 24 * dt;
      const hit = this.things.find((thing) => !thing.gone && (thing.kind === 'mine' || thing.kind === 'fish' || thing.kind === 'jelly') && Math.hypot(thing.x - shot.x, this.swim(thing) - shot.y) < 1.05);
      if (hit) {
        hit.gone = true;
        this.counts.booms += 1;
        this.bonus += 5;
        this.emit('boom', hit.x, this.swim(hit));
      }
      const wall = this.wall(shot.x);
      return !hit && shot.x < this.x + 16 && shot.y < wall.top && shot.y > wall.bottom;
    });
  }

  private touch(dt: number) {
    const reach = 1.15;
    for (const thing of this.things) {
      if (thing.gone) continue;
      if (thing.kind === 'fish' && thing.x - this.x < 15) thing.x -= 2.6 * dt;
      const dx = thing.x - this.x;
      if (Math.abs(dx) > 5) continue;
      const dy = this.swim(thing) - this.y;
      const d = Math.hypot(dx, dy);
      const { kind } = thing;
      if (kind === 'pillar') {
        if (Math.abs(dx) < 0.85 && Math.abs(dy) < thing.size + 0.3) this.hurt();
        continue;
      }
      if (kind === 'jelly' || kind === 'mine' || kind === 'fish') {
        if (d < (kind === 'fish' ? 0.85 : 0.95)) {
          if (kind === 'mine' && this.safe <= 0) {
            thing.gone = true;
            this.emit('boom', thing.x, thing.y);
          }
          this.hurt();
        }
        continue;
      }
      if ((kind === 'pearl' || kind === 'big') && d < 1.2 + this.boost.magnet * 0.65 && d > 0.3) {
        thing.x -= (dx / d) * 11 * dt;
        thing.y -= (dy / d) * 11 * dt;
      }
      if (d > (kind === 'chest' ? 1.7 : reach)) continue;
      thing.gone = true;
      this.emit(kind, thing.x, thing.y);
      if (kind === 'air') this.air = Math.min(1, this.air + 0.8);
      else if (kind === 'torpedo') this.ammo += 3 + this.boost.torpedo;
      else if (kind === 'shield') this.shield = true;
      else {
        const worth = kind === 'pearl' ? 1 : kind === 'big' ? 3 : 10;
        this.counts.pearls += worth;
        this.bonus += worth * 3;
        if (kind === 'chest') this.counts.chests += 1;
      }
    }
    if (this.things.length > 60) this.things = this.things.filter((thing) => thing.x > this.x - 22);
  }

  private hurt() {
    if (this.safe > 0 || this.over) return;
    this.safe = 1.3;
    if (this.shield) {
      this.shield = false;
      this.emit('saved');
      return;
    }
    this.hull -= 1;
    this.emit('hurt');
    if (this.hull > 0) return;
    this.over = true;
    this.emit('dead');
  }
}
