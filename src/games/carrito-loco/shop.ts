import { between, clamp, createRng, damp, pick } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

export const GOODS = ['tomate', 'leche', 'pan', 'queso', 'plátano', 'huevos', 'pescado', 'piña'] as const;
export type Good = (typeof GOODS)[number];
/** Los bajos se saltan; los altos, hay que rodearlos. */
export const LOW = ['spill', 'crate', 'sign'] as const;
export const TALL = ['cans', 'pallet', 'granny'] as const;
export type Block = (typeof LOW)[number] | (typeof TALL)[number];
export const LANE = 2.6;
export const PLACE = 330;
export interface Item { d: number; x: number; y: number; kind: 'good' | 'block' | 'coupon' | 'magnet' | 'rocket' | 'shield'; good?: Good; block?: Block; done: boolean; vx: number; phase: number }
export type ShopEvent = { type: 'good' | 'wrong' | 'list' | 'coupon' | 'magnet' | 'rocket' | 'shield' | 'saved' | 'crash' | 'smash' | 'jump' | 'land' | 'over'; x: number; y: number; d: number; good?: Good; block?: Block; value?: number };

const isLow = (block: Block) => (LOW as readonly string[]).includes(block);

/** Tres pasillos, una lista de la compra y ningún freno. */
export class Shop {
  d = 0;
  lane = 1;
  x = 0;
  y = 0;
  vy = 0;
  lives: number;
  safe = 0;
  spin = 0;
  magnet = 0;
  rocket = 0;
  shield = false;
  over = false;
  score = 0;
  time = 0;
  items: Item[] = [];
  list: { good: Good; got: boolean }[] = [];
  load: Good[] = [];
  readonly events: ShopEvent[] = [];
  readonly counts = { lists: 0, goods: 0, jumps: 0, coupons: 0, rockets: 0, clean: 0 };
  private next = 24;
  private mistakes = 0;
  private hop = false;
  private readonly rng: Rng;
  private readonly up: { wheels: number; magnet: number; rocket: number; coupon: number };

  constructor(seed: number, { wheels = 0, patience = 0, magnet = 0, rocket = 0, coupon = 0 } = {}) {
    this.rng = createRng(seed);
    this.up = { wheels, magnet, rocket, coupon };
    this.lives = 3 + patience;
    this.newList();
    while (this.next < 80) this.row();
  }

  get speed() {
    return (10.5 + Math.min(this.d / 60, 12)) * (this.rocket > 0 ? 1.7 : 1) * clamp(0.4 + this.time, 0, 1);
  }

  private emit(type: ShopEvent['type'], extra: Partial<ShopEvent> = {}) {
    this.events.push({ type, x: this.x, y: this.y, d: this.d, ...extra });
  }

  private newList() {
    const goods = [...GOODS];
    this.list = Array.from({ length: Math.min(5, 3 + Math.floor(this.counts.lists / 2)) }, () => ({ good: goods.splice(Math.floor(this.rng() * goods.length), 1)[0]!, got: false }));
    this.mistakes = 0;
  }

  private row() {
    const { rng, next: d } = this;
    const wanted = this.list.filter((item) => !item.got).map((item) => item.good);
    const free = Math.floor(rng() * 3);
    const add = (kind: Item['kind'], lane: number, extra: Partial<Item> = {}) => this.items.push({ kind, d, x: (lane - 1) * LANE, y: 0, done: false, vx: 0, phase: rng() * 6, ...extra });
    const hard = clamp(d / 700, 0, 1);
    for (let lane = 0; lane < 3; lane++) {
      const roll = rng();
      if (lane === free) {
        if (roll < 0.42 && wanted.length > 0) add('good', lane, { good: pick(rng, wanted) });
        else if (roll < 0.5) add('good', lane, { good: pick(rng, GOODS) });
        else if (roll < 0.84) for (let i = 0; i < 5; i++) add('coupon', lane, { d: d - 3 + i * 1.7 });
        else if (roll < 0.95 && d > 60) add(roll < 0.88 ? 'magnet' : roll < 0.92 ? 'rocket' : 'shield', lane);
        continue;
      }
      if (roll < 0.34 + hard * 0.1) {
        const block = pick(rng, LOW);
        add('block', lane, { block });
        // Premio para quien se atreve a saltar.
        if (rng() < 0.5) for (let i = 0; i < 3; i++) add('coupon', lane, { d: d - 1.7 + i * 1.7, y: i === 1 ? 2.1 : 1.6 });
      } else if (roll < 0.62 + hard * 0.12) {
        const block = pick(rng, TALL);
        add('block', lane, { block, vx: block === 'granny' && d > 150 ? 0.9 : 0 });
      } else if (roll < 0.84 && wanted.length > 0) add('good', lane, { good: rng() < 0.6 ? pick(rng, wanted) : pick(rng, GOODS) });
    }
    this.next += 9.2 + this.speed * 0.34 + between(rng, 0, 2);
  }

  move(dir: number) {
    const lane = clamp(this.lane + dir, 0, 2);
    if (lane === this.lane || this.over) return false;
    this.lane = lane;
    return true;
  }

  jump() {
    if (this.over) return;
    if (this.y > 0.6) {
      this.hop = true;
      return;
    }
    this.vy = 9.6;
    this.emit('jump');
  }

  step(dt: number) {
    if (this.over) return;
    this.time += dt;
    for (const key of ['safe', 'spin', 'magnet', 'rocket'] as const) this[key] = Math.max(0, this[key] - dt);
    this.d += this.speed * dt;
    while (this.next < this.d + 80) this.row();
    this.x = damp(this.x, (this.lane - 1) * LANE, 13 + this.up.wheels * 2.4, dt);
    this.vy -= 27 * dt;
    this.y += this.vy * dt;
    if (this.y <= 0) {
      if (this.vy < -5) this.emit('land');
      this.y = 0;
      this.vy = 0;
      if (this.hop) this.jump();
      this.hop = false;
    }
    for (const item of this.items) if (!item.done && item.d - this.d < 14) this.touch(item, dt);
    if (this.items.length > 70) this.items = this.items.filter((item) => item.d > this.d - 9);
  }

  private touch(item: Item, dt: number) {
    const ahead = item.d - this.d;
    const [dx, dy] = [item.x - this.x, item.y - this.y];
    if (item.kind === 'coupon' && this.magnet > 0 && ahead < 10) {
      item.x -= dx * Math.min(1, dt * 9);
      item.d -= Math.max(0, ahead) * Math.min(1, dt * 4);
      item.y -= dy * Math.min(1, dt * 9);
    }
    if (item.vx) {
      // La abuela cruza sin mirar, pero nunca se sale del pasillo.
      item.x += item.vx * dt;
      if (Math.abs(item.x) > LANE + 0.2) item.vx = -Math.sign(item.x) * Math.abs(item.vx);
    }
    if (item.kind !== 'block') {
      if (Math.abs(ahead) > 1.1 || Math.abs(dx) > 1.2 || Math.abs(dy) > 1.7) return;
      item.done = true;
      this.take(item);
      return;
    }
    if (ahead > 0.9 || Math.abs(dx) > 1.3) return;
    if (ahead < -0.9) {
      item.done = true;
      if (isLow(item.block!) && this.y > 0.4) {
        this.counts.jumps += 1;
        this.score += 3;
      }
      return;
    }
    if (isLow(item.block!) && this.y > (item.block === 'spill' ? 0.2 : 0.7)) return;
    if (this.safe > 0) return;
    item.done = true;
    if (this.rocket > 0) {
      this.score += 5;
      this.emit('smash', { x: item.x, d: item.d, block: item.block });
      return;
    }
    this.safe = 1.4;
    if (this.shield) {
      this.shield = false;
      this.emit('saved', { block: item.block });
      return;
    }
    this.lives -= 1;
    this.spin = item.block === 'spill' ? 0.8 : 0.4;
    this.emit('crash', { block: item.block });
    if (this.lives > 0) return;
    this.over = true;
    this.emit('over');
  }

  private take(item: Item) {
    if (item.kind === 'coupon') {
      this.counts.coupons += 1;
      this.score += 1;
      this.emit('coupon', { x: item.x, y: item.y });
      return;
    }
    if (item.kind !== 'good') {
      if (item.kind === 'magnet') this.magnet = 7 + this.up.magnet * 1.4;
      else if (item.kind === 'rocket') {
        this.rocket = 3 + this.up.rocket * 0.6;
        this.counts.rockets += 1;
      } else this.shield = true;
      this.emit(item.kind as 'magnet' | 'rocket' | 'shield');
      return;
    }
    const wanted = this.list.find((one) => one.good === item.good && !one.got);
    if (!wanted) {
      this.mistakes += 1;
      this.score += 1;
      this.emit('wrong', { good: item.good });
      return;
    }
    wanted.got = true;
    this.counts.goods += 1;
    this.score += 10;
    this.load.push(wanted.good);
    this.emit('good', { good: item.good });
    if (this.list.some((one) => !one.got)) return;
    const value = 40 + this.counts.lists * 10;
    this.counts.lists += 1;
    if (this.mistakes === 0) this.counts.clean += 1;
    this.counts.coupons += 5 + this.up.coupon * 3;
    this.score += value;
    this.load = [];
    this.emit('list', { value });
    this.newList();
  }
}
