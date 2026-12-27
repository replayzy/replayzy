import { between, clamp, createRng, damp } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

export const WIDE = 10.5;
export const ZONE = 45;
/** Por especie: valor, tamaño, velocidad y profundidad desde la que sale. */
export const FISH = {
  sardina: { name: 'Sardina', value: 5, size: 0.75, speed: 1.8, from: 0 },
  bota: { name: 'Bota vieja', value: 1, size: 0.8, speed: 0.4, from: 0 },
  payaso: { name: 'Pez payaso', value: 8, size: 0.8, speed: 2.4, from: 6 },
  dorada: { name: 'Dorada', value: 12, size: 1, speed: 2.2, from: 16 },
  tortuga: { name: 'Tortuga', value: 16, size: 1.15, speed: 1, from: 26 },
  globo: { name: 'Pez globo', value: 20, size: 1.1, speed: 1.1, from: 38 },
  cofre: { name: 'Cofre', value: 50, size: 1.05, speed: 0, from: 34 },
  espada: { name: 'Pez espada', value: 35, size: 1.35, speed: 4.2, from: 58 },
  tiburon: { name: 'Tiburón', value: 45, size: 1.6, speed: 3, from: 76 },
  farol: { name: 'Pez farol', value: 60, size: 1.2, speed: 1.4, from: 95 },
  calamar: { name: 'Calamar', value: 75, size: 1.3, speed: 2, from: 118 },
  leviatan: { name: 'Leviatán', value: 300, size: 2.3, speed: 1.6, from: 150 },
} as const;
export type Species = keyof typeof FISH;
const COMMON: readonly Species[] = ['sardina', 'payaso', 'dorada', 'tortuga', 'globo', 'espada', 'tiburon', 'farol', 'calamar'];

export interface Fish { x: number; y: number; dir: 1 | -1; kind: Species; gold: boolean; hooked: number; phase: number }
export type SeaEvent = { type: 'cast' | 'bump' | 'turn' | 'hook' | 'full' | 'land' | 'sold' | 'ready' | 'done'; x: number; y: number; fish?: Fish; value?: number };

/** El lance completo: bajar esquivando, subir enganchando y vender. `y` es profundidad. */
export class Fishing {
  phase: 'ready' | 'down' | 'up' | 'count' = 'ready';
  casts = 3;
  x = WIDE / 2;
  goal = WIDE / 2;
  depth = 0;
  deepest = 0;
  record = 0;
  score = 0;
  haul = 0;
  line = 0;
  safe = 0;
  over = false;
  fish: Fish[] = [];
  bag: Fish[] = [];
  readonly caught = new Set<Species>();
  readonly events: SeaEvent[] = [];
  readonly counts = { fish: 0, chests: 0, gold: 0, full: 0, leviathan: 0 };
  readonly room: number;
  private filled = 0;
  private wait = 0;
  private readonly rng: Rng;
  private readonly up: { line: number; hook: number; reel: number };

  constructor(seed: number, { basket = 0, line = 0, hook = 0, reel = 0 } = {}) {
    this.rng = createRng(seed);
    this.room = 12 + basket * 4;
    this.up = { line, hook, reel };
    this.stock();
  }

  private emit(type: SeaEvent['type'], extra: Partial<SeaEvent> = {}) {
    this.events.push({ type, x: this.x, y: this.depth, ...extra });
  }

  private stock() {
    this.fish = [];
    this.filled = 7;
    this.fill(50);
  }

  private fill(until: number) {
    const { rng } = this;
    while (this.filled < until) {
      const y = this.filled;
      const options = COMMON.filter((kind) => FISH[kind].from <= y);
      const roll = rng();
      // Lo hondo trae lo raro, sin quitar del todo lo corriente.
      let kind = options[Math.max(0, options.length - 1 - Math.floor(rng() ** 1.6 * Math.min(5, options.length)))]!;
      if (roll < 0.05) kind = 'bota';
      else if (roll < 0.085 && y > FISH.cofre.from) kind = 'cofre';
      else if (roll < 0.105 && y > FISH.leviatan.from) kind = 'leviatan';
      this.fish.push({ x: between(rng, 0.5, WIDE - 0.5), y, dir: rng() < 0.5 ? 1 : -1, kind, gold: kind !== 'bota' && kind !== 'cofre' && rng() < 0.035, hooked: 0, phase: rng() * 6 });
      this.filled += between(rng, 1.55, 3.3) - clamp(y / 90, 0, 1);
    }
  }

  steer(x: number) {
    this.goal = clamp(x, 0.35, WIDE - 0.35);
  }

  cast() {
    if (this.phase !== 'ready') return;
    this.phase = 'down';
    this.depth = this.up.reel * 5;
    this.fish = this.fish.filter((fish) => fish.y > this.depth + 5);
    this.deepest = 0;
    this.bag = [];
    this.line = this.up.line;
    this.safe = 0.7;
    this.emit('cast', { y: 0 });
  }

  step(dt: number, move = 0) {
    if (this.over) return;
    if (move) this.steer(this.x + move * 1.5);
    this.x = damp(this.x, this.goal, 9, dt);
    for (const fish of this.fish) {
      if (fish.hooked) continue;
      fish.x += fish.dir * FISH[fish.kind].speed * dt;
      if (fish.x < 0.2 || fish.x > WIDE - 0.2) fish.dir = fish.x < 0.2 ? 1 : -1;
    }
    this.safe = Math.max(0, this.safe - dt);
    if (this.phase === 'down') this.sink(dt);
    else if (this.phase === 'up') this.rise(dt);
    else if (this.phase === 'count') this.sell(dt);
  }

  private sink(dt: number) {
    this.depth += Math.min(13, 6.2 + this.depth * 0.055) * dt;
    this.fill(this.depth + 38);
    this.deepest = this.depth;
    this.record = Math.max(this.record, this.depth);
    if (this.safe > 0) return;
    const first = this.fish.find((fish) => this.touches(fish, 0.8));
    if (!first) return;
    if (this.line > 0) {
      this.line -= 1;
      this.safe = 0.9;
      this.emit('bump');
      return;
    }
    this.phase = 'up';
    this.emit('turn');
    this.hook(first);
  }

  private rise(dt: number) {
    const full = this.bag.length >= this.room;
    this.depth -= (full ? 26 : Math.min(10.5, 6.2 + this.depth * 0.04)) * dt;
    if (!full) for (const fish of this.fish) if (this.bag.length < this.room && this.touches(fish, 1.35 + this.up.hook * 0.16)) this.hook(fish);
    if (this.depth > 0) return;
    this.depth = 0;
    this.phase = 'count';
    this.wait = 0.5;
    this.haul = 0;
    this.emit('land');
  }

  private touches(fish: Fish, reach: number) {
    const { size } = FISH[fish.kind];
    return !fish.hooked && Math.abs(fish.x - this.x) < 0.62 * size * reach && Math.abs(fish.y - this.depth) < 0.42 * size * reach;
  }

  private hook(fish: Fish) {
    this.bag.push(fish);
    fish.hooked = this.bag.length;
    this.emit('hook', { x: fish.x, y: fish.y, fish });
    if (this.bag.length < this.room) return;
    this.counts.full += 1;
    this.emit('full');
  }

  private sell(dt: number) {
    this.wait -= dt;
    if (this.wait > 0) return;
    const next = this.bag.shift();
    if (next) {
      const value = FISH[next.kind].value * (next.gold ? 5 : 1);
      this.score += value;
      this.haul += value;
      this.caught.add(next.kind);
      if (next.kind === 'cofre') this.counts.chests += 1;
      else if (next.kind !== 'bota') this.counts.fish += 1;
      if (next.kind === 'leviatan') this.counts.leviathan += 1;
      if (next.gold) this.counts.gold += 1;
      this.wait = Math.max(0.07, 0.2 - this.bag.length * 0.006);
      this.emit('sold', { fish: next, value });
      return;
    }
    this.casts -= 1;
    if (this.casts === 0) {
      this.over = true;
      this.emit('done');
      return;
    }
    this.phase = 'ready';
    this.stock();
    this.emit('ready');
  }
}
