import { between, clamp, createRng, damp } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

export type Kind = 'croqueta' | 'golden' | 'shoe' | 'cactus' | 'pot' | 'cloth' | 'magnet' | 'coffee';
const BAD: readonly Kind[] = ['shoe', 'cactus', 'pot'];
export const isBad = (kind: Kind) => BAD.includes(kind);
export const TOP = 7.6;
export interface Drop { x: number; y: number; vx: number; vy: number; kind: Kind; angle: number; spin: number; done: boolean }
export type FeastEvent = { type: 'catch' | 'golden' | 'miss' | 'bonk' | 'serve' | 'round' | 'cloth' | 'magnet' | 'coffee' | 'full' | 'over'; x: number; y: number; value?: number; kind?: Kind };
/** Más allá de aquí la pila ya no crece: toca servir. */
export const MOST = 20;

/** Atrapar, apilar y llevar a la mesa antes de que un zapato lo tire todo. */
export class Feast {
  x = 0;
  vx = 0;
  lean = 0;
  pile: ('croqueta' | 'golden')[] = [];
  lives: number;
  dizzy = 0;
  magnet = 0;
  coffee = 0;
  round = 1;
  served = 0;
  score = 0;
  time = 0;
  over = false;
  /** Pausa entre tandas para mirar el sitio nuevo. */
  rest = 1.5;
  granny = 0;
  throwing = 0;
  goal: number | null = null;
  steer = 0;
  drops: Drop[] = [];
  readonly most: number;
  readonly wide: number;
  readonly events: FeastEvent[] = [];
  readonly counts = { caught: 0, golden: 0, rounds: 0, dodged: 0, tower: 0, crumbs: 0 };
  private wait = 0.6;
  private spot = 0;
  private serving = 0;
  private batch = 0;
  private readonly rng: Rng;
  private readonly up: { legs: number; plate: number; power: number; tip: number };

  constructor(seed: number, tall = false, { legs = 0, plate = 0, cloth = 0, power = 0, tip = 0 } = {}) {
    this.rng = createRng(seed);
    this.wide = tall ? 3.7 : 6.4;
    this.up = { legs, plate, power, tip };
    this.most = 4 + cloth;
    this.lives = this.most;
    this.spot = between(this.rng, -1, 1) * 2;
  }

  get need() { return 12 + this.round * 6; }
  get hard() { return clamp(this.time / 150, 0, 1); }
  get reach() { return 0.92 + this.up.plate * 0.07; }
  /** Altura de la fuente con su pila. */
  get plateY() { return 2.35 + Math.ceil(this.pile.length / 3) * 0.24; }

  private emit(type: FeastEvent['type'], x: number, y: number, extra: Partial<FeastEvent> = {}) {
    this.events.push({ type, x, y, ...extra });
  }

  step(dt: number) {
    if (this.over) return;
    this.time += dt;
    for (const key of ['dizzy', 'magnet', 'coffee', 'rest', 'throwing'] as const) this[key] = Math.max(0, this[key] - dt);
    const before = this.x;
    const top = (this.dizzy > 0 ? 3.5 : 9.4 + this.up.legs * 0.6) * (this.coffee > 0 ? 1.4 : 1);
    if (this.steer) this.x += this.steer * top * dt;
    else if (this.goal !== null) this.x += clamp(this.goal - this.x, -top * 1.25 * dt, top * 1.25 * dt);
    this.x = clamp(this.x, -this.wide, this.wide);
    this.vx = damp(this.vx, (this.x - before) / dt, 14, dt);
    this.lean = damp(this.lean, clamp(this.vx * 0.03, -0.3, 0.3), 6, dt);
    this.fry(dt);
    for (const drop of this.drops) this.fall(drop, dt);
    this.drops = this.drops.filter((drop) => !drop.done);
    this.serve(dt);
  }

  /** La abuela camina hasta el sitio y entonces suelta: se la puede leer. */
  private fry(dt: number) {
    this.granny += clamp(this.spot - this.granny, -7 * dt, 7 * dt);
    if (this.rest > 0) return;
    this.wait -= dt;
    if (this.wait > 0 || Math.abs(this.spot - this.granny) > 0.1) return;
    const { rng, hard } = this;
    const roll = rng();
    const danger = 0.1 + hard * 0.2;
    const treat = 0.94;
    const kind: Kind = roll < 0.06 ? 'golden' : roll < 0.06 + danger ? (['shoe', 'cactus', 'pot'] as const)[Math.floor(rng() * 3)]! : roll > treat && this.time > 12 ? (this.lives < this.most && rng() < 0.6 ? 'cloth' : rng() < 0.5 ? 'magnet' : 'coffee') : 'croqueta';
    this.drops.push({ x: this.granny, y: TOP, vx: kind === 'golden' ? between(rng, -0.7, 0.7) : 0, vy: 0.6, kind, angle: rng() * 6, spin: between(rng, -4, 4), done: false });
    this.throwing = 0.25;
    // A partir de la segunda tanda, a veces suelta la sartén entera.
    if (this.batch === 0 && this.round > 1 && rng() < 0.12) this.batch = 4;
    if (this.batch > 0) {
      this.batch -= 1;
      this.wait = 0.16;
      this.spot = clamp(this.granny + 0.75 * (this.granny > 0 ? -1 : 1), -this.wide + 0.7, this.wide - 0.7);
      return;
    }
    this.wait = 0.92 - hard * 0.42 + rng() * 0.25;
    this.spot = clamp(this.granny + between(rng, -1, 1) * (2.4 + hard * 2.2), -this.wide + 0.7, this.wide - 0.7);
  }

  private fall(drop: Drop, dt: number) {
    drop.vy += (3.4 + this.hard * 3) * dt;
    drop.y -= drop.vy * dt;
    drop.x = clamp(drop.x + drop.vx * dt, -this.wide, this.wide);
    drop.angle += drop.spin * dt;
    const bad = isBad(drop.kind);
    const far = Math.abs(drop.x - this.x);
    if (!bad && this.magnet > 0 && far < 3.4 && drop.y < 5.5) drop.x += clamp(this.x - drop.x, -9 * dt, 9 * dt);
    const plate = this.plateY;
    if (drop.y < plate + 0.2 && drop.y > plate - 1.5 && far < (bad ? 0.68 : this.reach)) {
      drop.done = true;
      this.take(drop, plate);
    } else if (drop.y <= 0.2) {
      drop.done = true;
      if (bad) this.counts.dodged += 1;
      else if (drop.kind === 'croqueta' || drop.kind === 'golden') this.stain('miss', drop.x, 0.3, drop.kind);
    }
  }

  private take({ kind, x }: Drop, y: number) {
    if (isBad(kind)) {
      this.pile = [];
      this.dizzy = 0.9;
      this.stain('bonk', x, y, kind);
    } else if (kind === 'cloth') {
      this.lives = Math.min(this.most, this.lives + 1);
      this.emit('cloth', x, y);
    } else if (kind === 'magnet' || kind === 'coffee') {
      this[kind] = 6 + this.up.power * 1.2;
      this.emit(kind, x, y);
    } else {
      this.counts.caught += 1;
      if (kind === 'golden') this.counts.golden += 1;
      if (this.pile.length >= MOST) {
        this.score += 1;
        this.emit('full', x, y);
        return;
      }
      this.pile.push(kind as 'croqueta' | 'golden');
      this.emit(kind === 'golden' ? 'golden' : 'catch', x, y);
    }
  }

  private stain(type: 'miss' | 'bonk', x: number, y: number, kind: Kind) {
    this.lives -= 1;
    this.emit(type, x, y, { kind });
    if (this.lives > 0) return;
    this.over = true;
    this.emit('over', x, y);
  }

  /** Lo que valdría la pila si se sirviera ahora: cuanto más alta, mejor. */
  get worth() {
    const golden = this.pile.filter((one) => one === 'golden').length;
    const many = 1 + Math.floor(this.pile.length / 5);
    return (this.pile.length + golden * 4) * many;
  }

  private serve(dt: number) {
    const near = Math.abs(this.x) > this.wide - 0.75;
    this.serving = near && this.pile.length > 0 ? this.serving + dt : 0;
    if (this.serving < 0.1) return;
    const value = this.worth;
    const many = this.pile.length;
    this.score += value;
    this.served += many;
    this.counts.tower = Math.max(this.counts.tower, many);
    this.counts.crumbs += Math.ceil((many / 3) * (1 + this.up.tip * 0.2));
    this.pile = [];
    this.serving = 0;
    this.emit('serve', this.x, 1.6, { value });
    if (this.served < this.need) return;
    const prize = 15 + this.round * 10;
    this.score += prize;
    this.counts.rounds += 1;
    this.counts.crumbs += 5;
    this.round += 1;
    this.served = 0;
    this.rest = 2.4;
    this.drops = [];
    this.lives = Math.min(this.most, this.lives + 1);
    this.emit('round', 0, 3, { value: prize });
  }
}
