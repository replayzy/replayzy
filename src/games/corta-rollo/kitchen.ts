import { between, createRng } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

export const FOODS = ['salmon', 'egg', 'shrimp', 'roll', 'cucumber', 'avocado', 'onigiri'] as const;
export type Food = (typeof FOODS)[number];
export type Kind = Food | 'puffer' | 'koi' | 'ice' | 'wasabi';
export interface Item { kind: Kind; x: number; y: number; vx: number; vy: number; angle: number; spin: number; roll: number }
export interface Half { kind: Kind; side: -1 | 1; x: number; y: number; vx: number; vy: number; angle: number; spin: number; tumble: number }
export interface Tuna { x: number; y: number; hits: number; left: number; hurt: number; dir: number }
export type KitchenEvent = { type: 'cut' | 'stroke' | 'puffer' | 'drop' | 'koi' | 'ice' | 'wasabi' | 'order' | 'tuna' | 'slash' | 'caught' | 'launch' | 'place' | 'over'; x: number; y: number; value?: number; kind?: Kind; angle?: number };
const GRAVITY = 14.4;
export const TUNA_HITS = 12;
/** Comandas que se sirven antes de zarpar hacia el siguiente sitio. */
export const PER_PLACE = 3;

/** Barco de sushi: se corta en el aire, se completan comandas y al pez globo ni tocarlo. */
export class Kitchen {
  items: Item[] = [];
  halves: Half[] = [];
  order: { food: Food; need: number; have: number }[] = [];
  served = 0;
  lives: number;
  readonly most: number;
  wave = 0;
  wait = 1.6;
  frenzy = 0;
  slow = 0;
  double = 0;
  tuna: Tuna | null = null;
  score = 0;
  time = 0;
  over = false;
  stroke = 0;
  readonly events: KitchenEvent[] = [];
  readonly counts = { cuts: 0, orders: 0, stroke: 0, koi: 0, tuna: 0, coins: 0, dropped: 0 };
  private readonly rng: Rng;
  private readonly up: { edge: number; gold: number; tip: number };
  private inTuna = false;
  private spray = 0;
  private mercy = 0;

  /** `w` y `h`: mitad del ancho y del alto que se ven. */
  constructor(seed: number, public w: number, public h: number, { edge = 0, lives = 0, gold = 0, tip = 0 } = {}) {
    this.rng = createRng(seed);
    this.up = { edge, gold, tip };
    this.lives = this.most = 3 + lives;
    this.ask();
  }

  get place() { return Math.floor(this.served / PER_PLACE); }

  private emit(type: KitchenEvent['type'], x = 0, y = 0, more: Partial<KitchenEvent> = {}) { this.events.push({ type, x, y, ...more }); }

  private ask() {
    const pool = [...FOODS] as Food[];
    const kinds = Math.min(3, 1 + Math.floor((this.served + 1) / 2));
    this.order = Array.from({ length: kinds }, () => ({ food: pool.splice(Math.floor(this.rng() * pool.length), 1)[0]!, need: 2 + Math.floor(this.rng() * Math.min(3, 1 + this.served * 0.3)), have: 0 }));
  }

  private pick(): Kind {
    const { rng } = this;
    const want = this.order.filter((item) => item.have < item.need);
    // La mitad de lo que salta sirve para la comanda.
    return rng() < 0.5 && want.length > 0 ? want[Math.floor(rng() * want.length)]!.food : FOODS[Math.floor(rng() * FOODS.length)]!;
  }

  private toss(kind: Kind, delay = 0) {
    const { rng, w, h } = this;
    const x = between(rng, -w * 0.68, w * 0.68);
    this.items.push({ kind, x, y: -h - 1.6 - delay, vx: -x * between(rng, 0.1, 0.62), vy: Math.sqrt(2 * GRAVITY * h * 2 * between(rng, 0.66, 0.86)), angle: rng() * 6.28, spin: between(rng, -2.4, 2.4), roll: rng() * 6 });
  }

  private launch() {
    const { rng } = this;
    this.wave += 1;
    if (this.wave % 14 === 0) {
      const dir = rng() < 0.5 ? -1 : 1;
      this.tuna = { x: -dir * (this.w + 4), y: this.h * 0.12, hits: 0, left: 6.5, hurt: 0, dir };
      this.emit('tuna');
      this.wait = 1;
      return;
    }
    const count = Math.min(6, 1 + Math.floor(rng() * (1.5 + this.wave * 0.12)));
    for (let i = 0; i < count; i++) {
      const puffer = this.wave > 4 && rng() < Math.min(0.24, 0.07 + this.wave * 0.004);
      this.toss(puffer ? 'puffer' : this.pick(), i * 0.8);
    }
    if (this.wave > 3 && rng() < 0.085 + this.up.gold * 0.02) this.toss((['koi', 'ice', 'wasabi'] as const)[Math.floor(rng() * 3)]!, 1.5);
    this.emit('launch');
    this.wait = Math.max(0.85, 1.95 - this.wave * 0.024);
  }

  step(real: number) {
    if (this.over) return;
    this.time += real;
    this.slow = Math.max(0, this.slow - real);
    this.double = Math.max(0, this.double - real);
    const dt = real * (this.slow > 0 ? 0.45 : 1);
    // Lo que aún está en el aire tras el frenesí tampoco cuenta.
    this.mercy = this.frenzy > 0 ? 2.8 : Math.max(0, this.mercy - dt);
    if (this.tuna) this.swim(this.tuna, dt);
    else if (this.frenzy > 0) {
      this.frenzy -= dt;
      this.spray -= dt;
      if (this.spray <= 0) {
        this.spray = 0.17;
        this.toss(this.pick());
      }
      this.wait = Math.max(this.wait, 1.4);
    } else {
      this.wait -= dt;
      if (this.wait <= 0) this.launch();
    }
    for (const item of this.items) {
      item.vy -= GRAVITY * dt;
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.angle += item.spin * dt;
      item.roll += dt * 1.7;
    }
    for (const half of this.halves) {
      half.vy -= GRAVITY * dt;
      half.x += half.vx * dt;
      half.y += half.vy * dt;
      half.angle += half.spin * dt;
      half.tumble += dt * 4;
    }
    const floor = -this.h - 1.7;
    this.halves = this.halves.filter((half) => half.y > floor - 1);
    const fallen = this.items.filter((item) => item.y < floor && item.vy < 0);
    if (fallen.length === 0) return;
    this.items = this.items.filter((item) => !fallen.includes(item));
    for (const item of fallen) {
      // En pleno frenesí nadie cuenta lo que se cae.
      if (!FOODS.includes(item.kind as Food) || this.mercy > 0 || this.over) continue;
      this.counts.dropped += 1;
      this.emit('drop', item.x, -this.h + 1);
      this.hurt();
    }
  }

  private swim(tuna: Tuna, dt: number) {
    tuna.left -= dt;
    tuna.hurt = Math.max(0, tuna.hurt - dt * 5);
    const goal = tuna.left > 0.6 ? Math.sin(this.time * 0.9) * this.w * 0.22 : tuna.dir * (this.w + 7);
    tuna.x += (goal - tuna.x) * Math.min(1, dt * 2.4);
    if (tuna.left <= 0) {
      this.tuna = null;
      this.wait = 0.8;
    }
  }

  begin() { this.stroke = 0; this.inTuna = false; }

  finish(x: number, y: number) {
    this.counts.stroke = Math.max(this.counts.stroke, this.stroke);
    if (this.stroke >= 3) {
      const value = this.stroke * 2 * (this.double > 0 ? 2 : 1);
      this.score += value;
      this.emit('stroke', x, y, { value: this.stroke });
    }
    this.stroke = 0;
  }

  slice(ax: number, ay: number, bx: number, by: number) {
    if (this.over) return;
    const length = Math.hypot(bx - ax, by - ay) || 1;
    const gap = (x: number, y: number, stretch = 1) => {
      const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length ** 2));
      return Math.hypot((x - ax - (bx - ax) * t) / stretch, y - ay - (by - ay) * t);
    };
    const angle = Math.atan2(by - ay, bx - ax);
    if (this.tuna) {
      const inside = gap(this.tuna.x, this.tuna.y, 2.4) < 1.6;
      if (inside && !this.inTuna) this.slash(this.tuna, angle);
      this.inTuna = inside;
    }
    for (const item of this.items) {
      const reach = item.kind === 'puffer' ? 0.86 : 1.02 + this.up.edge * 0.07;
      if (gap(item.x, item.y) > reach) continue;
      this.items = this.items.filter((other) => other !== item);
      if (item.kind === 'puffer') {
        this.emit('puffer', item.x, item.y);
        this.finish(item.x, item.y);
        this.hurt();
        return;
      }
      this.split(item, angle);
      this.hit(item, angle);
    }
  }

  private split({ kind, x, y, vx, vy }: Pick<Item, 'kind' | 'x' | 'y' | 'vx' | 'vy'>, angle: number) {
    for (const side of [-1, 1] as const) this.halves.push({ kind, side, x, y, angle, spin: side * 2.4, tumble: 0, vx: vx + Math.sin(angle) * side * 3, vy: Math.max(vy, 1.6) - Math.cos(angle) * side * 2.4 });
  }

  private hit({ kind, x, y }: Item, angle: number) {
    const times = this.double > 0 ? 2 : 1;
    this.stroke += 1;
    this.counts.cuts += 1;
    if (kind === 'koi') {
      this.frenzy = 3.6;
      this.counts.koi += 1;
      this.score += 10 * times;
      this.emit('koi', x, y, { angle, kind });
    } else if (kind === 'ice') {
      this.slow = 5;
      this.emit('ice', x, y, { angle, kind });
    } else if (kind === 'wasabi') {
      this.double = 8;
      this.emit('wasabi', x, y, { angle, kind });
    } else {
      this.score += times;
      this.emit('cut', x, y, { angle, kind });
      const line = this.order.find((item) => item.food === kind);
      if (line && line.have < line.need) line.have += 1;
      if (this.order.every((item) => item.have >= item.need)) this.serve(x, y, times);
    }
  }

  private serve(x: number, y: number, times: number) {
    const value = (10 + this.order.reduce((sum, item) => sum + item.need, 0) * 3) * times;
    const before = this.place;
    this.score += value;
    this.served += 1;
    this.counts.orders += 1;
    this.counts.coins += 4 + this.served + this.up.tip * 2;
    this.emit('order', x, y, { value });
    if (this.place > before) {
      this.lives = Math.min(this.most, this.lives + 1);
      this.emit('place');
    }
    this.ask();
  }

  private slash(tuna: Tuna, angle: number) {
    tuna.hits += 1;
    tuna.hurt = 1;
    this.score += this.double > 0 ? 4 : 2;
    this.emit('slash', tuna.x, tuna.y, { angle, value: TUNA_HITS - tuna.hits });
    if (tuna.hits < TUNA_HITS) return;
    const value = 60 * (this.double > 0 ? 2 : 1);
    this.score += value;
    this.counts.tuna += 1;
    this.counts.coins += 12;
    this.emit('caught', tuna.x, tuna.y, { value });
    for (let i = 0; i < 8; i++) this.split({ kind: 'salmon', x: tuna.x + (i - 3.5) * 0.7, y: tuna.y, vx: (i - 3.5) * 1.6, vy: 5 + this.rng() * 5 }, i);
    this.tuna = null;
    this.wait = 1.6;
  }

  private hurt() {
    this.lives -= 1;
    if (this.lives > 0) return;
    this.over = true;
    this.emit('over');
  }
}
