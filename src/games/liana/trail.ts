import { between, clamp, createRng } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

/** Medidas en unidades del mundo: 1 = un metro. La `y` crece hacia arriba y el río está a -6. */
export const RIVER = -6.2;
const GRAVITY = 28.75;
const FAST = 23;
export const PLACE = 130;

export interface Hook { x: number; y: number; barrel: boolean; used: boolean }
export interface Mango { x: number; y: number; gold: boolean }
export interface Thing { kind: 'hippo' | 'wasps' | 'leaf' | 'magnet'; x: number; y: number; used: boolean }
export type TrailEvent = { type: 'grab' | 'jump' | 'perfect' | 'mango' | 'gold' | 'barrel' | 'fire' | 'hippo' | 'wasps' | 'leaf' | 'magnet' | 'log' | 'splash'; x: number; y: number };

/** El recorrido y la física del balanceo, sin dibujar nada. */
export class Trail {
  x = 0;
  y = 1;
  vx = 0;
  vy = 0;
  readonly hooks: Hook[] = [{ x: 3, y: 8.2, barrel: false, used: false }];
  mangos: Mango[] = [];
  things: Thing[] = [];
  grip: { hook: Hook; length: number } | null = null;
  barrel: { hook: Hook; time: number } | null = null;
  glide = 0;
  magnet = 0;
  dizzy = 0;
  logs: number;
  started = false;
  over = false;
  far = 0;
  score = 0;
  time = 0;
  readonly events: TrailEvent[] = [];
  readonly counts = { vines: 0, mangos: 0, barrels: 0, hippos: 0, perfect: 0 };
  private last: Hook | null = null;
  private bonus = 0;
  private readonly rng: Rng;
  private readonly boost: { grip: number; leaf: number; magnet: number; gold: number };

  constructor(seed: number, { grip = 0, leaf = 0, magnet = 0, log = 0, gold = 0 } = {}) {
    this.rng = createRng(seed);
    this.boost = { grip, leaf, magnet, gold };
    this.logs = log;
    this.grow(80);
    this.grab(this.hooks[0]!);
  }

  private grow(until: number) {
    while (this.hooks.at(-1)!.x < until) {
      const last = this.hooks.at(-1)!;
      const hard = clamp(last.x / 420, 0, 1);
      const n = this.hooks.length;
      const barrel = n > 6 && !last.barrel && this.rng() < 0.13;
      const gap = last.barrel ? between(this.rng, 11, 13) : between(this.rng, 5.8 + hard * 1.2, 7.4 + hard * 2);
      const x = last.x + gap;
      this.hooks.push({ x, y: barrel ? between(this.rng, 1, 3) : 8.2 + between(this.rng, -1.2, 1), barrel, used: false });
      const roll = this.rng();
      const gold = this.rng() < 0.05 + this.boost.gold * 0.03;
      // Hilera de mangos en arco, por donde pasa un buen salto.
      if (last.barrel || roll < 0.55) for (let i = 0; i < 5; i++) {
        const t = i / 4;
        this.mangos.push({ x: last.x + gap * (0.25 + t * 0.5), y: (last.barrel ? 6 : 1.6) + Math.sin(t * Math.PI) * 1.5, gold: gold && i === 2 });
      } else if (gold) this.mangos.push({ x: x - gap / 2, y: 3.2, gold: true });
      if (n < 5) continue;
      const dice = this.rng();
      if (dice < 0.2) this.things.push({ kind: 'hippo', x: x - gap * 0.4, y: RIVER, used: false });
      else if (dice < 0.2 + hard * 0.2 && last.x > 90) this.things.push({ kind: 'wasps', x: x - gap / 2, y: between(this.rng, -2.6, -0.4), used: false });
      else if (dice > 0.955) this.things.push({ kind: 'leaf', x: x - gap / 2, y: 2.4, used: false });
      else if (dice > 0.92) this.things.push({ kind: 'magnet', x: x - gap / 2, y: 2.4, used: false });
    }
  }

  private emit(type: TrailEvent['type'], x = this.x, y = this.y) {
    this.events.push({ type, x, y });
  }

  hold() {
    this.started = true;
    if (this.barrel) {
      this.fire();
      return;
    }
    if (this.grip || this.dizzy > 0) return;
    const reach = 11.6 + this.boost.grip * 0.5;
    const far = (hook: Hook) => Math.hypot(hook.x - this.x, hook.y - this.y);
    // La liana más cercana por delante o justo encima.
    const near = this.hooks.filter((hook) => !hook.barrel && hook !== this.last && hook.x > this.x - 1.5 && far(hook) < reach).toSorted((a, b) => far(a) - far(b))[0];
    if (near) this.grab(near);
  }

  private grab(hook: Hook) {
    this.grip = { hook, length: clamp(Math.hypot(hook.x - this.x, hook.y - this.y), 3.8, 8.2) };
    this.last = hook;
    if (hook.used) return;
    hook.used = true;
    if (!this.started) return;
    this.counts.vines += 1;
    this.emit('grab');
  }

  release() {
    if (!this.grip || !this.started) return;
    const angle = Math.atan2(this.x - this.grip.hook.x, this.grip.hook.y - this.y);
    this.grip = null;
    const perfect = this.vx > 0 && angle > 0.5 && angle < 0.95;
    this.vx *= perfect ? 1.14 : 1.08;
    this.vy = this.vy * 1.06 + (perfect ? 3 : 2.2);
    if (perfect) {
      this.counts.perfect += 1;
      this.bonus += 2;
    }
    this.emit(perfect ? 'perfect' : 'jump');
  }

  /** Ángulo al que apunta el barril en este momento. */
  get aim() {
    return this.barrel ? 0.72 + Math.sin(this.barrel.time * 2.6) * 0.42 : 0.8;
  }

  private fire() {
    const { aim } = this;
    this.barrel = null;
    this.vx = Math.cos(aim) * FAST;
    this.vy = Math.sin(aim) * FAST;
    this.counts.barrels += 1;
    this.emit('fire');
  }

  step(dt: number) {
    if (this.over) return;
    this.time += dt;
    if (!this.started) {
      // Se columpia sola hasta el primer toque.
      const hook = this.hooks[0]!;
      const a = Math.sin(this.time * 1.9) * 0.55;
      this.x = hook.x + Math.sin(a) * 7.2;
      this.y = hook.y - Math.cos(a) * 7.2;
      this.vx = Math.cos(this.time * 1.9) * 7.5;
      this.vy = 0;
      this.grip = { hook, length: 7.2 };
      return;
    }
    this.glide -= dt;
    this.magnet -= dt;
    this.dizzy -= dt;
    if (this.barrel) {
      this.barrel.time += dt;
      if (this.barrel.time > 4) this.fire();
      return;
    }
    const soft = this.glide > 0 && !this.grip && this.vy < 0;
    this.vy -= GRAVITY * dt * (soft ? 0.28 : 1);
    if (soft) this.vy = Math.max(this.vy, -5);
    if (this.grip) this.swing(dt);
    else {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
    }
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > FAST) {
      this.vx *= FAST / speed;
      this.vy *= FAST / speed;
    }
    this.grow(this.x + 60);
    this.touch(dt);
    this.far = Math.max(this.far, this.x);
    this.score = Math.max(0, Math.floor(this.far)) + this.bonus;
    if (this.y > RIVER) return;
    this.emit(this.logs > 0 ? 'log' : 'splash', this.x, RIVER);
    if (this.logs > 0) {
      this.logs -= 1;
      this.y = RIVER;
      this.vy = 24;
      this.vx = Math.max(this.vx, 9);
      this.last = null;
    } else this.over = true;
  }

  private swing(dt: number) {
    const { hook, length } = this.grip!;
    // Un empujoncito a favor del balanceo mantiene el ritmo.
    this.vx += Math.sign(this.vx) * 4.25 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const [dx, dy] = [this.x - hook.x, this.y - hook.y];
    const d = Math.hypot(dx, dy) || 1;
    this.x = hook.x + (dx / d) * length;
    this.y = hook.y + (dy / d) * length;
    const out = (this.vx * dx + this.vy * dy) / d;
    this.vx -= (dx / d) * out;
    this.vy -= (dy / d) * out;
    if (this.y > hook.y - 0.75) this.vy = Math.min(this.vy, 0);
  }

  private touch(dt: number) {
    if (!this.grip) for (const hook of this.hooks) {
      if (!hook.barrel || hook.used || Math.hypot(hook.x - this.x, hook.y - this.y) > 1.8) continue;
      hook.used = true;
      Object.assign(this, { x: hook.x, y: hook.y, vx: 0, vy: 0, last: null, barrel: { hook, time: 0 } });
      this.emit('barrel');
      return;
    }
    this.mangos = this.mangos.filter((mango) => {
      const d = Math.hypot(mango.x - this.x, mango.y - this.y);
      if (this.magnet > 0 && d < 7) {
        mango.x += ((this.x - mango.x) / d) * 22 * dt;
        mango.y += ((this.y - mango.y) / d) * 22 * dt;
      }
      if (d > 1.35) return mango.x > this.x - 30;
      this.counts.mangos += mango.gold ? 5 : 1;
      this.bonus += mango.gold ? 10 : 2;
      this.emit(mango.gold ? 'gold' : 'mango', mango.x, mango.y);
      return false;
    });
    for (const thing of this.things) {
      if (thing.used) continue;
      const [dx, dy] = [Math.abs(thing.x - this.x), this.y - thing.y];
      if (thing.kind === 'hippo') {
        if (dx > 1.9 || dy > 1.5 || this.vy > 0) continue;
        thing.used = true;
        this.vy = 21;
        this.vx = Math.max(this.vx, 9);
        this.last = null;
        this.counts.hippos += 1;
      } else if (Math.hypot(dx, dy) > 1.3) continue;
      else {
        thing.used = true;
        if (thing.kind === 'leaf') this.glide = 7 + this.boost.leaf * 1.3;
        else if (thing.kind === 'magnet') this.magnet = 9 + this.boost.magnet * 1.6;
        else {
          // Las avispas te hacen soltar un momento.
          this.grip = null;
          this.last = null;
          this.dizzy = 0.35;
          this.vx *= 0.55;
          this.vy = 9;
        }
      }
      this.emit(thing.kind, thing.x, thing.y);
    }
    this.things = this.things.filter((thing) => thing.x > this.x - 30);
    while (this.hooks[0]!.x < this.x - 30) this.hooks.shift();
  }
}
